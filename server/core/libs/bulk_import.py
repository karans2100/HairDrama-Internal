import logging
from typing import Dict, List, Tuple

import pandas as pd
from core import db
from core.models.product.product import Product, ProductTag
from core.models.product.tag import Tag
from flask import request

from .barcode import clean_barcode
from .exceptions import HDCoError
from .helpers import get_ist_now
from .response import APIResponse

# --------------------------------------------------------------------------- #
#                           Module‑wide Logger Setup                          #
# --------------------------------------------------------------------------- #
# Use a dedicated logger namespace so production handlers (e.g. GELF / CloudWatch)
# can route bulk‑import events separately from the rest of the app.
logger = logging.getLogger("hdco.bulk_import.products")

# Emit one verbose row‑level log every N rows (only visible if DEBUG enabled)
LOG_DETAIL_EVERY = 100

# Helper for structured audit events (INFO level)


def _audit(event: str, **kv):
    """Emit an INFO log with a top‑level *event* field so logs are easy to query."""
    logger.info(event, extra={"event": event, **kv})


# --------------------------------------------------------------------------- #
#                              Public entry‑point                             #
# --------------------------------------------------------------------------- #


def bulk_import_products(user_id: int, _user_role):
    """Bulk import products (CSV/XLSX) with simple insert / update logic."""

    _audit("import_start", user_id=user_id)

    if "file" not in request.files:
        _audit("import_abort", reason="file_missing", user_id=user_id)
        return APIResponse.respond({"message": "No file was uploaded"}, 400)

    file = request.files["file"]
    logger.debug("Received file %s (content_type=%s)", file.filename, file.content_type)

    try:
        # 1) load → DataFrame
        df = _read_file_to_dataframe(file)
        logger.debug("Loaded %s → %d×%d DataFrame", file.filename, *df.shape)

        # 2) validate & normalise
        df, col_map, tags_col = _validate_and_prepare_dataframe(df)
        logger.debug("Column map=%s | tags_col=%s", col_map, tags_col)

        # 3) process
        processed = _process_products_in_batches((df, col_map, tags_col), user_id)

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
#                               Helper functions                              #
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
    keep_cols = list(col_map.values()) + ([tags_col] if tags_col else [])
    df = df[keep_cols].dropna(subset=[col_map["sku"]])

    logger.debug("DataFrame trimmed to %d×%d", *df.shape)
    return df, col_map, tags_col


def _create_column_mapping(df_cols, model_cols):
    mapping = {}
    for df_col in df_cols:
        for model_col in model_cols:
            if df_col.lower() == model_col.lower():
                mapping[model_col] = df_col
                break
    return mapping


def _process_products_in_batches(df_tup, user_id):
    df, col_map, tags_col = df_tup
    BATCH = 100
    total = len(df)
    processed = 0
    _audit("batch_processing_start", total=total, batch_size=BATCH, user_id=user_id)

    for start in range(0, total, BATCH):
        batch_df = df.iloc[start : start + BATCH]
        processed += _process_batch(batch_df, col_map, tags_col, user_id)
        logger.info(
            "Batch %d‑%d processed (%d/%d)",
            start,
            min(start + BATCH, total) - 1,
            processed,
            total,
        )
    return processed


def _process_batch(batch_df, col_map, tags_col, user_id):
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

    if payload:
        inserted, updated = _save_products(payload)
        _process_product_tags(sku_tags, user_id)
        _audit("batch_saved", inserted=inserted, updated=updated, user_id=user_id)

    return len(payload)


def _prepare_product_data(rec: Dict, map_: Dict, user_id: int) -> Dict:
    d = dict(
        updated_by=user_id,
        sku=rec.get(map_["sku"]),
    )

    # created_* are added only when record is new
    d_new_flags = {
        "created_by": user_id,
        "created_at": get_ist_now(),
    }

    for field, df_col in map_.items():
        if field == "sku":
            continue
        val = rec.get(df_col)
        if _is_empty(val):
            continue  # skip empty values to preserve existing data
        if field == "mrp":
            try:
                d[field] = float(val)
            except (ValueError, TypeError):
                logger.debug("Invalid MRP '%s' for SKU %s skipped", val, d["sku"])
                continue
        elif field in {"barcode", "myntra_style_id"}:
            d[field] = clean_barcode(val)
        else:
            d[field] = val

    d.setdefault("extra_new_flags", d_new_flags)  # marker for new‑row detection later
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
    """Insert new products or update existing ones, preserving non‑supplied fields.

    Returns
    -------
    inserted, updated : int
    """
    if not records:
        return 0, 0

    # Gather SKUs and fetch existing ones in a single query
    skus = [r["sku"] for r in records]
    existing = {
        p.sku: p for p in db.session.query(Product).filter(Product.sku.in_(skus)).all()
    }

    new_objects: List[Product] = []
    updated_count = 0

    for rec in records:
        sku = rec["sku"]
        product = existing.get(sku)

        # Remove the helper key before using the dict
        new_flags = rec.pop("extra_new_flags", None)

        if product:
            # Update only non‑null columns; keep existing value intact otherwise
            for col, val in rec.items():
                if _is_empty(val):
                    continue
                if col in {"created_by", "created_at"}:  # never overwrite these
                    continue
                setattr(product, col, val)
            product.updated_at = get_ist_now()
            updated_count += 1
        else:
            # Merge creation flags & add new product
            if new_flags:
                rec.update(new_flags)
            new_objects.append(Product(**rec))

    if new_objects:
        db.session.add_all(new_objects)

    db.session.commit()
    logger.debug(
        "Products saved (inserted=%d, updated=%d)", len(new_objects), updated_count
    )
    return len(new_objects), updated_count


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

