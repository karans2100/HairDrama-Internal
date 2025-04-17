from flask import Blueprint, request
from core.libs.exceptions import HDCoError
from core.models.product.product import Product
from core import db, app
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schemas import product_schema, products_schema
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from sqlalchemy import update

product_resources = Blueprint("product_resources", __name__)


@product_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """Create a new product using the request."""
    payload = request.get_json()
    barcode = payload["barcode"]
    sku = payload["sku"]
    if Product.get_by_barcode(barcode):
        return APIResponse.respond(
            {"message": f"Barcode: {barcode} already exists"}, 403
        )
    elif Product.get_by_sku(sku):
        return APIResponse.respond({"message": f"sku: {sku} already exists"}, 403)
    try:
        product = Product(
            sku=sku,
            name=payload["name"],
            brand=payload["brand"],
            category=payload["category"],
            sub_category=payload["sub_category"],
            classification=payload["classification"],
            barcode=barcode,
            image_url=payload["image_url"],
            color=payload["color"],
            size=payload["size"],
            hsn=payload["hsnCode"],
            calculated_mrp=payload["calculated_mrp"],
            landing_price=["landing_price"],
            cogs=["cogs"],
            cost_price=["cost_price"],
            base_cost=["base_cose"],
            unit_of_measure=payload["unit_of_measure"],
            material=payload["material"],
            weight=payload["weight"],
            height_dimension=payload["height_dimension"],
            width_dimension=payload["width_dimension"],
            length_dimesnion=payload["length_dimesnion"],
            description=payload["description"],
            remark=payload["remark"],
            created_by=user_id,
            updated_by=user_id,
        )
        db.session.add(product)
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
    product_id = payload["id"]
    if not Product.get_by_id(product_id):
        return APIResponse.respond({"message": "Product does not exist"}, 403)

    payload.pop("id")
    payload["updated_by"] = user_id
    try:
        stmt = update(Product).where(Product.id == product_id).values(payload)
        db.session.execute(stmt)
        db.session.commit()
        return APIResponse.respond({"message": "Product updated successfully"}, 200)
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
        if not product:
            return APIResponse.respond({"message": "Product does not exist"}, 403)
        return APIResponse.respond(product_schema.dump(product), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@product_resources.route("/", methods=["GET"], strict_slashes=False)
@check_jwt
def list_products(user_id, user_role):
    """List all products."""
    try:
        products = Product.get_all()

        if not products:
            return APIResponse.respond({"message": "no products in database"}, 204)
        return APIResponse.respond(products_schema.dump(products), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)
