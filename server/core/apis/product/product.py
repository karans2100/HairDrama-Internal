import pandas as pd
from core import db
from core.libs.barcode import clean_barcode
from core.libs.exceptions import HDCoError
from core.libs.helpers import get_ist_now
from core.libs.jwt import check_jwt
from core.libs.response import APIResponse
from core.libs.user_helper import role_required
from core.models.product.product import Product, ProductFabric, ProductTag
from core.models.product.tag import Tag
from flask import Blueprint, request, url_for
from .schemas import product_schema, products_schema

product_resources = Blueprint("product_resources", __name__)


@product_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """Create a new product using the request."""
    payload = request.get_json()
    print(payload)

    # Required fields
    sku = payload.get("sku")
    barcode = payload.get("barcode")
    name = payload.get("name")
    image_url = payload.get("image_url", "")
    mrp = payload.get("mrp")
    print(
        f"sku: {sku}, barcode: {barcode}, name:{name}, image_url:{image_url}, mrp:{mrp}"
    )
    if not sku or not name or not mrp:
        return APIResponse.respond(
            {"message": "sku, name, mrp, and image_url are required"}, 400
        )

    if Product.get_by_barcode(barcode) and barcode != None:
        print("yes")
        print(barcode)
        return APIResponse.respond(
            {"message": f"Barcode: {barcode} already exists"}, 403
        )
    elif Product.get_by_sku(sku):
        return APIResponse.respond({"message": f"sku: {sku} already exists"}, 403)
    try:
        # List of valid columns to dynamically set
        model_fields = {
            column.name
            for column in Product.__table__.columns
            if column.name not in ("id", "created_by", "updated_by", "created_at")
        }

        # Initialize product with required fields
        product = Product(
            sku=sku,
            name=name,
            mrp=mrp,
            image_url=image_url,
            created_by=user_id,
            updated_by=user_id,
        )

        # Dynamically set all other allowed fields from payload
        for key, value in payload.items():
            if key in model_fields and hasattr(product, key):
                setattr(product, key, value)

        db.session.add(product)
        db.session.flush()  # Ensure `product.id` is available before M2M inserts

        # Handle Many-to-Many: Fabrics
        fabric_ids = payload.get("fabricIds", [])
        for fid in fabric_ids:
            db.session.add(ProductFabric(product_id=product.id, fabric_id=fid))

        # Handle Many-to-Many: Tags
        tag_ids = payload.get("tagIds", [])
        for tid in tag_ids:
            db.session.add(ProductTag(product_id=product.id, tag_id=tid))

        db.session.commit()
        return APIResponse.respond(product_schema.dump(product), 200)

    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def edit(user_id, user_role):
    """Edit an existing product, using id."""
    payload = request.get_json()
    product_id = payload.get("id")
    if not product_id:
        return APIResponse.respond({"message": "Product ID is required"}, 400)

    product = Product.get_by_id(product_id)
    if not product:
        return APIResponse.respond({"message": "Product does not exist"}, 404)

    payload.pop("id", None)
    payload["updated_by"] = user_id

    # --- Step 1: Filter out only column fields ---
    column_keys = {col.name for col in Product.__table__.columns}
    column_data = {k: v for k, v in payload.items() if k in column_keys}

    # --- Step 1.5: Convert "null"/"" to None for DB compatibility ---
    for key in column_data:
        if isinstance(column_data[key], str) and column_data[key].lower() == "null":
            column_data[key] = None
        elif column_data[key] == "":
            column_data[key] = None

    try:
        # --- Step 2: Update basic fields using ORM ---
        for key, value in column_data.items():
            setattr(product, key, value)

        # --- Step 3: Handle relationships separately ---

        # Fabrics (many-to-many via association table)
        if "fabricIds" in payload:
            from core.models.product.fabric import Fabric

            fabrics = Fabric.query.filter(Fabric.id.in_(payload["fabricIds"])).all()
            product.fabric_links = [ProductFabric(fabric=f) for f in fabrics]

        if "tagIds" in payload:
            from core.models.product.tag import Tag

            tags = Tag.query.filter(Tag.id.in_(payload["tagIds"])).all()
            product.tag_links = [ProductTag(tag=t) for t in tags]

        db.session.commit()
        return APIResponse.respond(product_schema.dump(product), 200)

    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def delete(user_id, user_role):
    """Delete a product, using id."""
    product_id = request.get_json()["id"]
    product = Product.get_by_id(product_id)
    try:
        if not product:
            return APIResponse.respond({"message": "Product does not exist"}, 403)
        db.session.delete(product)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"product: {product.name} is deleted"}, 200
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_resources.route("/get", methods=["GET"], strict_slashes=False)
@check_jwt
def get(user_id, user_role):
    """Get a single product's details by ID."""
    product_id = request.args.get("id")
    try:
        product = Product.get_by_id(product_id)
        print(product_schema.dump(product))
        if not product:
            return APIResponse.respond({"message": "Product does not exist"}, 403)
        return APIResponse.respond(product_schema.dump(product), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@product_resources.route("/", methods=["GET"], strict_slashes=False)
@check_jwt
def list_products(user_id, user_role):
    """List all products with optional search and pagination."""
    try:
        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 10, type=int)
        search_term = request.args.get("search", "", type=str).strip()

        # Validation for page and per_page
        if page < 1:
            return APIResponse.respond(
                {"message": "Page must be a positive integer."}, 400
            )
        if per_page < 1 or per_page > 100:
            return APIResponse.respond(
                {"message": "Per page must be between 1 and 100."}, 400
            )

        # Base query
        products_query = Product.query.order_by(db.asc(Product.sku))
        # Apply search filter if search term exists
        if search_term:
            products_query = (
                products_query.join(Product.tag_links, isouter=True)
                .join(ProductTag.tag, isouter=True)
                .filter(
                    db.or_(
                        Product.name.ilike(f"%{search_term}%"),
                        Product.sku.ilike(f"%{search_term}%"),
                        Tag.name.ilike(f"%{search_term}%"),
                        # Add more fields as needed
                    )
                )
                .distinct()
            )

        # Paginate
        paginated_products = products_query.paginate(
            page=page, per_page=per_page, error_out=False
        )

        if not paginated_products.items:
            return APIResponse.respond(
                {
                    "message": (
                        "Page number exceeds available pages"
                        if page > 1
                        else "No products match the search term."
                    )
                },
                404 if page > 1 else 204,
            )

        # Prepare response
        # Deduplicate by product ID
        unique_products = {
            product.id: product for product in paginated_products.items
        }.values()

        # Prepare response
        response = {
            "products": products_schema.dump(unique_products),
            "pagination": {
                "total_items": paginated_products.total,
                "total_pages": paginated_products.pages,
                "current_page": page,
                "per_page": per_page,
                "has_next": paginated_products.has_next,
                "has_prev": paginated_products.has_prev,
            },
        }

        # Add pagination links
        if paginated_products.has_next:
            response["pagination"]["next_page"] = url_for(
                "product_resources.list_products",
                page=page + 1,
                per_page=per_page,
                search=search_term,
                _external=True,
            )
        if paginated_products.has_prev:
            response["pagination"]["prev_page"] = url_for(
                "product_resources.list_products",
                page=page - 1,
                per_page=per_page,
                search=search_term,
                _external=True,
            )

        return APIResponse.respond(response, 200)

    except Exception as e:
        # Log specific error
        HDCoError.server_error(rollback_db=False, error=e)
        return APIResponse.respond({"message": "Internal Server Error"}, 500)


@product_resources.route("/import", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def bulk_import_products(user_id, user_role):
    """Bulk import products using xlsx or csv files, mapping to Product model and handling empty fields"""
    files = request.files
    if "file" not in files:
        return APIResponse.respond({"message": "no file was uploaded"}, 400)

    file = files["file"]
    try:
        filename = file.filename.lower()
        if filename.endswith(".xlsx"):
            df = pd.read_excel(file)
        elif filename.endswith(".csv"):
            df = pd.read_csv(file)
        else:
            return APIResponse.respond({"message": "unsupported file format"}, 400)

        # Get model fields
        product_columns = [col.key for col in db.inspect(Product).c]
        required_key = "sku"
        if required_key not in [col.lower() for col in df.columns]:
            return APIResponse.respond(
                {"message": f"Missing required column: {required_key}"}, 400
            )

        # Normalize column names
        df.columns = [col.strip() for col in df.columns]
        column_mapping = {}
        for col in df.columns:
            for model_col in product_columns:
                if col.strip().lower() == model_col.lower():
                    column_mapping[model_col] = col

        if required_key not in column_mapping:
            return APIResponse.respond(
                {"message": "Missing 'sku' field matching Product model."}, 400
            )

        df = df[list(column_mapping.values())].dropna(
            subset=[column_mapping[required_key]]
        )
        total_rows = len(df)
        print(f"Processing {total_rows} valid products")

        BATCH_SIZE = 100
        imported_count = 0

        for i in range(0, total_rows, BATCH_SIZE):
            batch_df = df.iloc[i : i + BATCH_SIZE]
            batch_records = batch_df.to_dict("records")
            batch_skus = [
                record[column_mapping[required_key]] for record in batch_records
            ]

            existing_skus = Product.get_existing_skus(batch_skus)

            new_records = [
                record
                for record in batch_records
                if record[column_mapping[required_key]] not in existing_skus
            ]

            mapped_batch = []
            for record in new_records:
                item = {}

                for model_field, df_column in column_mapping.items():
                    value = record.get(df_column)

                    # Normalize empty values
                    if pd.isna(value) or str(value).strip() in ["", "-", "nan", "NaN"]:
                        item[model_field] = None
                    else:
                        # Optionally cast known numeric fields
                        if model_field == "mrp":
                            try:
                                item[model_field] = float(value)
                            except:
                                item[model_field] = None
                        else:
                            item[model_field] = value

                # Add meta fields
                item["created_by"] = user_id
                item["updated_by"] = user_id
                item["created_at"] = get_ist_now()

                # Clean barcode if present
                if "barcode" in item and item["barcode"]:
                    item["barcode"] = clean_barcode(item["barcode"])

                if "myntra_style_id" in item and item["myntra_style_id"]:
                    item["myntra_style_id"] = clean_barcode(item["myntra_style_id"])

                mapped_batch.append(item)

            if mapped_batch:
                db.session.execute(db.insert(Product).values(mapped_batch))
                db.session.commit()
                imported_count += len(mapped_batch)
                print(f"Imported {imported_count}/{total_rows} products")

        return APIResponse.respond(
            {"message": f"Successfully imported {imported_count} new products"}, 200
        )

    except Exception as e:
        db.session.rollback()
        print(f"Error during import: {str(e)}")
        HDCoError.server_error(rollback_db=True, error=e)
        return APIResponse.respond({"message": f"Error processing file: {str(e)}"}, 500)


@product_resources.route("/ids", methods=["GET"], strict_slashes=False)
@check_jwt
def get_products_by_ids(user_id, user_role):
    """Get products by a list of IDs provided by query params."""
    try:
        ids_all = request.args.get("ids")
        if not ids_all:
            return APIResponse.respond({"message": "Missing IDs query parameter"}, 400)

        try:
            ids = [int(id_str) for id_str in ids_all.split(",")]
        except:
            return APIResponse.respond({"message": "Invalid IDs format"}, 400)

        # Fetch all matching products
        products = Product.query.filter(Product.id.in_(ids)).all()

        # Sort products based on the order in `ids`
        products_by_id = {product.id: product for product in products}
        sorted_products = [products_by_id[id_] for id_ in ids if id_ in products_by_id]

        if not sorted_products:
            return APIResponse.respond({"message": "No products in database"}, 204)

        return APIResponse.respond(products_schema.dump(sorted_products), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)
