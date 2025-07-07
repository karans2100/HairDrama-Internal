import enum
import logging
from typing import Dict, List, Tuple

import pandas as pd
from core import db
from core.models.product.brand import Brand
from core.models.product.category.category import productCategory
from core.models.product.category.sub_category import productSubCategory
from core.models.product.classification import Classification
from core.models.product.fabric import Fabric
from core.models.product.hsn import hsnCode
from core.models.product.product import (Product, ProductFabric,
                                         ProductStatusEnum, ProductTag,
                                         TypeEnum)
from core.models.product.size import Size
from core.models.product.tag import Tag
from flask import request

from .barcode import clean_barcode
from .exceptions import HDCoError
from .helpers import get_ist_now
from .response import APIResponse

# --------------------------------------------------------------------------- #
#                           Module-wide Logger Setup                          #
# --------------------------------------------------------------------------- #
logger = logging.getLogger("hdco.bulk_import.products")
LOG_DETAIL_EVERY = 100  # row-level log cadence


def _audit(event: str, **kv):
    logger.info(event, extra={"event": event, **kv})


# --------------------------------------------------------------------------- #
#                        CONFIG — Foreign-Key fields                          #
# --------------------------------------------------------------------------- #
# maps csv-column-name → (model, lookup_attr, product_column)
_FK_FIELDS = {
    "brand": (Brand, "name", "brand"),
    "classification": (Classification, "name", "classification"),
    "category": (productCategory, "code", "category"),
    "sub_category": (productSubCategory, "code", "sub_category"),
    "size": (Size, "name", "size"),
    "hsn": (hsnCode, "code", "hsn"),
}

_FK_CACHE: dict[Tuple[str, str], int] = {}


def _resolve_fk(field: str, value: str) -> int | None:
    if field not in _FK_FIELDS or _is_empty(value):
        return None

    model, lookup_attr, _ = _FK_FIELDS[field]
    value_norm = str(value).strip().lower()
    cache_key = (field, value_norm)

    if cache_key in _FK_CACHE:
        return _FK_CACHE[cache_key]

    row = (
        db.session.query(model.id)
        .filter(getattr(model, lookup_attr).ilike(value_norm))
        .one_or_none()
    )
    if not row:
        raise ValueError(f"Unknown {field} value '{value}' (create it first)")
    _FK_CACHE[cache_key] = row.id
    return row.id


def _validate_foreign_keys(batch_df: pd.DataFrame):
    errors = []
    for field in _FK_FIELDS:
        if field not in batch_df.columns:
            continue
        for val in batch_df[field].dropna().unique():
            try:
                _ = _resolve_fk(field, val)
            except ValueError as e:
                errors.append(str(e))
    if errors:
        raise ValueError(" | ".join(errors))


# --------------------------------------------------------------------------- #
#                        CONFIG — Enum fields                                 #
# --------------------------------------------------------------------------- #
_ENUM_FIELDS: dict[str, type[enum.Enum]] = {
    "status": ProductStatusEnum,
    "type": TypeEnum,
}


def _resolve_enum(field: str, value: str):
    if field not in _ENUM_FIELDS or _is_empty(value):
        return None

    enum_cls = _ENUM_FIELDS[field]
    value_norm = str(value).strip().lower()

    try:
        member = next(
            m
            for m in enum_cls
            if m.name.lower() == value_norm or str(m.value).lower() == value_norm
        )
    except StopIteration:
        allowed = ", ".join(e.name for e in enum_cls)
        raise ValueError(f"Invalid {field} '{value}'. Allowed: {allowed}")

    return member  # enum member works with db.Enum()


def _validate_enums(batch_df: pd.DataFrame):
    errors = []
    for field, enum_cls in _ENUM_FIELDS.items():
        if field not in batch_df.columns:
            continue
        for v in batch_df[field].dropna().unique():
            try:
                _resolve_enum(field, v)
            except ValueError as e:
                errors.append(str(e))
    if errors:
        raise ValueError(" | ".join(errors))


# --------------------------------------------------------------------------- #
#                               Public entry-point                            #
# --------------------------------------------------------------------------- #
def bulk_import_products(user_id: int, _user_role):
    _audit("import_start", user_id=user_id)

    if "file" not in request.files:
        _audit("import_abort", reason="file_missing", user_id=user_id)
        return APIResponse.respond({"message": "No file was uploaded"}, 400)
    file = request.files["file"]

    try:
        df = _read_file_to_dataframe(file)
        df, col_map, tags_col, fabrics_col = _validate_and_prepare_dataframe(df)
        processed = _process_products_in_batches(
            (df, col_map, tags_col, fabrics_col), user_id
        )

        _audit("import_complete", processed=processed, user_id=user_id)
        return APIResponse.respond(
            {"message": f"Successfully imported/updated {processed} products"}, 200
        )

    except ValueError as ve:
        _audit("import_validation_error", error=str(ve), user_id=user_id)
        return APIResponse.respond({"message": str(ve)}, 400)

    except Exception as exc:
        logger.exception("Unhandled error during bulk import")
        db.session.rollback()
        HDCoError.server_error(rollback_db=True, error=exc)
        _audit("import_failure", error=str(exc), user_id=user_id)
        return APIResponse.respond({"message": f"Error processing file: {exc}"}, 500)


# --------------------------------------------------------------------------- #
#                              Helper functions                               #
# --------------------------------------------------------------------------- #
def _read_file_to_dataframe(file):
    fn = file.filename.lower()
    if fn.endswith(".xlsx"):
        return pd.read_excel(file)
    if fn.endswith(".csv"):
        return pd.read_csv(file)
    raise ValueError("Unsupported file type (use .csv or .xlsx)")


def _validate_and_prepare_dataframe(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict, str]:
    df.columns = [c.strip() for c in df.columns]
    if "sku" not in [c.lower() for c in df.columns]:
        raise ValueError("Missing required column: 'sku'")

    model_cols = [c.key for c in db.inspect(Product).c]
    col_map = _create_column_mapping(df.columns, model_cols)
    if "sku" not in col_map:
        raise ValueError("Missing 'sku' field matching product model")

    tags_col = "tags" if "tags" in df.columns else None
    fabrics_col = "fabrics" if "fabrics" in df.columns else None
    keep_cols = list(col_map.values())
    if tags_col:
        keep_cols.append(tags_col)
    if fabrics_col:
        keep_cols.append(fabrics_col)

    df = df[keep_cols].dropna(subset=[col_map["sku"]])
    return df, col_map, tags_col, fabrics_col


def _validate_fabrics(batch_df: pd.DataFrame, fabrics_col: str | None):
    if not fabrics_col or fabrics_col not in batch_df.columns:
        return
    values = {
        v.strip()
        for cell in batch_df[fabrics_col].dropna().unique()
        for v in str(cell).split(",")
        if not _is_empty(v)
    }
    if not values:
        return

    existing = {
        fab.code.lower(): fab.id
        for fab in db.session.query(Fabric).filter(
            Fabric.code.in_(values) | Fabric.name.in_(values)
        )
    }
    missing = [v for v in values if v.lower() not in existing]
    if missing:
        raise ValueError(f"Unknown fabric(s): {', '.join(missing)}")


def _process_product_fabrics(sku_fabrics: Dict[str, List[str]]):
    if not sku_fabrics:
        return

    # fetch all Fabric rows we need in one shot
    all_codes = {code for codes in sku_fabrics.values() for code in codes}
    fabrics = (
        db.session.query(Fabric)
        .filter(Fabric.code.in_(all_codes) | Fabric.name.in_(all_codes))
        .all()
    )
    code_map = {f.code.lower(): f for f in fabrics}
    name_map = {f.name.lower(): f for f in fabrics}

    for sku, codes in sku_fabrics.items():
        prod = Product.get_by_sku(sku)
        if not prod:
            continue

        for code in codes:
            fab = code_map.get(code.lower()) or name_map.get(code.lower())
            if not fab:  # should not happen, we validated earlier
                continue

            if not any(link.fabric_id == fab.id for link in prod.fabric_links):
                db.session.add(ProductFabric(product_id=prod.id, fabric_id=fab.id))
    db.session.commit()


def _extract_list_values(s):
    if _is_empty(s):
        return []
    return [v.strip() for v in str(s).split(",") if not _is_empty(v)]


def _create_column_mapping(df_cols, model_cols):
    mapping = {}
    for df_col in df_cols:
        for model_col in model_cols:
            if df_col.lower() == model_col.lower():
                mapping[model_col] = df_col
                break
    return mapping


def _process_products_in_batches(df_tup, user_id):
    df, col_map, tags_col, fabrics_col = df_tup
    BATCH = 100
    total, processed = len(df), 0
    _audit("batch_processing_start", total=total, batch_size=BATCH, user_id=user_id)

    for start in range(0, total, BATCH):
        batch_df = df.iloc[start : start + BATCH]

        # ---------- FAIL FAST VALIDATION ---------- #
        _validate_foreign_keys(batch_df)
        _validate_enums(batch_df)
        _validate_fabrics(batch_df, fabrics_col)
        # ------------------------------------------ #

        processed += _process_batch(batch_df, col_map, tags_col, fabrics_col, user_id)
        logger.info(
            "Batch %d-%d processed (%d/%d)",
            start,
            min(start + BATCH, total) - 1,
            processed,
            total,
        )
    return processed


def _process_batch(batch_df, col_map, tags_col, fabrics_col, user_id):
    rows = batch_df.to_dict("records")
    payload: List[Dict] = []
    sku_tags: Dict[str, List[str]] = {}

    for idx, row in enumerate(rows, start=1):
        pdata = _prepare_product_data(row, col_map, user_id)
        payload.append(pdata)

        if logger.isEnabledFor(logging.DEBUG) and idx % LOG_DETAIL_EVERY == 0:
            logger.debug(
                "Row %d | SKU=%s | keys=%s", idx, pdata.get("sku"), list(pdata.keys())
            )

        if tags_col and tags_col in row:
            sku = row.get(col_map["sku"])
            tag_list = _extract_tag_names(row.get(tags_col, ""))
            if tag_list:
                sku_tags[sku] = tag_list

        if fabrics_col and fabrics_col in row:
            sku = row.get(col_map["sku"])
            fab_list = _extract_list_values(row.get(fabrics_col, ""))
            if fab_list:
                sku_fabrics[sku] = fab_list

    if payload:
        inserted, updated = _save_products(payload)
        _process_product_tags(sku_tags, user_id)
        _process_product_fabrics(sku_fabrics)
        _audit("batch_saved", inserted=inserted, updated=updated, user_id=user_id)
    return len(payload)


def _prepare_product_data(rec: Dict, map_: Dict, user_id: int) -> Dict:
    d = {
        "sku": rec.get(map_["sku"]),
        "updated_by": user_id,
    }
    new_flags = {
        "created_by": user_id,
        "created_at": get_ist_now(),
    }

    for field, df_col in map_.items():
        if field == "sku":
            continue
        val = rec.get(df_col)
        if _is_empty(val):
            continue

        if field == "mrp":
            try:
                d[field] = float(val)
            except (ValueError, TypeError):
                logger.debug("Invalid MRP '%s' for SKU %s skipped", val, d["sku"])
                continue

        elif field in {"barcode", "myntra_style_id"}:
            d[field] = clean_barcode(val)

        elif field in _FK_FIELDS:
            fk_col = _FK_FIELDS[field][2]
            fk_id = _resolve_fk(field, val)
            if fk_id is not None:
                d[fk_col] = fk_id

        elif field in _ENUM_FIELDS:
            d[field] = _resolve_enum(field, val)

        else:
            d[field] = val

    d.setdefault("extra_new_flags", new_flags)
    return d


def _is_empty(v) -> bool:
    if v is None or pd.isna(v):
        return True
    return str(v).strip().lower() in {"", "-", "nan", "null", "none", "n/a", "na"}


def _extract_tag_names(s):
    if _is_empty(s):
        return []
    return [t.strip() for t in str(s).split(",") if not _is_empty(t)]


# ------------  Simple insert/update logic (NO UPSERT)  ------------ #
def _save_products(records: List[Dict]) -> Tuple[int, int]:
    if not records:
        return 0, 0

    skus = [r["sku"] for r in records]
    existing = {
        p.sku: p for p in db.session.query(Product).filter(Product.sku.in_(skus)).all()
    }

    new_objs: List[Product] = []
    updated = 0

    for rec in records:
        sku = rec["sku"]
        product = existing.get(sku)
        new_flags = rec.pop("extra_new_flags", None)

        if product:
            for col, val in rec.items():
                if _is_empty(val) or col in {"created_by", "created_at"}:
                    continue
                setattr(product, col, val)
            product.updated_at = get_ist_now()
            updated += 1
        else:
            if new_flags:
                rec.update(new_flags)
            new_objs.append(Product(**rec))

    if new_objs:
        db.session.add_all(new_objs)

    db.session.commit()
    return len(new_objs), updated


def _process_product_tags(sku_tags: Dict[str, List[str]], user_id: int):
    for sku, names in sku_tags.items():
        prod = Product.get_by_sku(sku)
        if not prod:
            logger.debug("SKU %s not found for tag processing", sku)
            continue
        _create_and_link_tags(prod, names, user_id)


def _create_and_link_tags(prod: Product, names: List[str], user_id: int):
    existing = db.session.query(Tag).filter(Tag.name.in_(names)).all()
    tag_map = {t.name: t for t in existing}

    for name in names:
        tag = tag_map.get(name)
        if not tag:
            tag = Tag(
                name=name,
                created_by=user_id,
                updated_by=user_id,
                created_at=get_ist_now(),
            )
            db.session.add(tag)
            db.session.flush()

        if not any(link.tag_id == tag.id for link in prod.tag_links):
            db.session.add(ProductTag(product_id=prod.id, tag_id=tag.id))

    db.session.commit()
    logger.debug("Linked %d tags to SKU %s", len(names), prod.sku)
