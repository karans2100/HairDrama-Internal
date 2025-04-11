from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.product.product import Product
from core import db, app
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schemas import product_schema, products_schema
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from sqlalchemy import update

product_resources = Blueprint("product_resources", __name__)


@product_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """
    Create a new product.

    ---
    tags:
      - Products
    security:
      - BearerAuth: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            sku:
              type: string
              description: The product's SKU.
            name:
              type: string
              description: The name of the product.
            brand:
              type: string
              description: The brand of the product.
            category:
              type: string
              description: The category of the product.
            sub_category:
              type: string
              description: The sub-category of the product.
            barcode:
              type: string
              description: The barcode of the product.
            image_url:
              type: string
              description: The URL of the product's image.
            color:
              type: string
              description: The color of the product.
            size:
              type: string
              description: The size of the product.
            hsn:
              type: string
              description: The HSN code of the product.
            mrp:
              type: number
              description: The MRP of the product.
            unit_of_measure:
              type: string
              description: The unit of measure for the product.
            material:
              type: string
              description: The material of the product.
            weight:
              type: number
              description: The weight of the product.
            height_dimension:
              type: number
              description: The height dimension of the product.
            width_dimension:
              type: number
              description: The width dimension of the product.
            length_dimesnion:
              type: number
              description: The length dimension of the product.
    responses:
      200:
        description: Product created successfully.
        schema:
          type: object
          properties:
            id:
              type: integer
            sku:
              type: string
            name:
              type: string
            # Add other product properties as needed
      403:
        description: Barcode or SKU already exists.
        schema:
          type: object
          properties:
            message:
              type: string
      500:
        description: Internal server error.
        schema:
          type: object
          properties:
            message:
              type: string
    """
    print(user_role, user_id)
    payload = request.get_json()
    print("payload: ", payload)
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
            barcode=barcode,
            image_url=payload["image_url"],
            color=payload["color"],
            size=payload["size"],
            hsn=payload["hsnCode"],
            mrp=payload["mrp"],
            unit_of_measure=payload["unit_of_measure"],
            material=payload["material"],
            weight=payload["weight"],
            height_dimension=payload["height_dimension"],
            width_dimension=payload["width_dimension"],
            length_dimesnion=payload["length_dimesnion"],
            created_by=user_id,
            updated_by=user_id,
        )
        print("product: ", product)
        db.session.add(product)
        db.session.commit()
        return APIResponse.respond(product_schema.dump(product), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def edit(user_id, user_role):
    """
    Edit an existing product.

    ---
    tags:
      - Products
    security:
      - BearerAuth: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            id:
              type: integer
              description: The ID of the product to edit.
            sku:
              type: string
              description: The product's SKU.
            name:
              type: string
              description: The name of the product.
            brand:
              type: string
              description: The brand of the product.
            category:
              type: string
              description: The category of the product.
            sub_category:
              type: string
              description: The sub-category of the product.
            barcode:
              type: string
              description: The barcode of the product.
            image_url:
              type: string
              description: The URL of the product's image.
            color:
              type: string
              description: The color of the product.
            size:
              type: string
              description: The size of the product.
            hsn:
              type: string
              description: The HSN code of the product.
            mrp:
              type: number
              description: The MRP of the product.
            unit_of_measure:
              type: string
              description: The unit of measure for the product.
            material:
              type: string
              description: The material of the product.
            weight:
              type: number
              description: The weight of the product.
            height_dimension:
              type: number
              description: The height dimension of the product.
            width_dimension:
              type: number
              description: The width dimension of the product.
            length_dimesnion:
              type: number
              description: The length dimension of the product.
    responses:
      200:
        description: Product updated successfully.
        schema:
          type: object
          properties:
            message:
              type: string
      403:
        description: Product does not exist.
        schema:
          type: object
          properties:
            message:
              type: string
      500:
        description: Internal server error.
        schema:
          type: object
          properties:
            message:
              type: string
    """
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
        HDCorpError.server_error(rollback_db=True, error=e)


@product_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def delete(user_id, user_role):
    """
    Delete a product.

    ---
    tags:
      - Products
    security:
      - BearerAuth: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            id:
              type: integer
              description: The ID of the product to delete.
    responses:
      200:
        description: Product deleted successfully.
        schema:
          type: object
          properties:
            message:
              type: string
      403:
        description: Product does not exist.
        schema:
          type: object
          properties:
            message:
              type: string
      500:
        description: Internal server error.
        schema:
          type: object
          properties:
            message:
              type: string
    """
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
        HDCorpError.server_error(rollback_db=True, error=e)


@product_resources.route("/get", methods=["GET"], strict_slashes=False)
@check_jwt
def get(user_id, user_role):
    """
    Get a single product's details by ID.

    ---
    tags:
      - Products
    security:
      - BearerAuth: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            id:
              type: integer
              description: The ID of the product to retrieve.
    responses:
      200:
        description: Product details retrieved successfully.
        schema:
          $ref: '#/definitions/Product'  # Use a definition if you have one
      403:
        description: Product does not exist.
        schema:
          type: object
          properties:
            message:
              type: string
      500:
        description: Internal server error.
        schema:
          type: object
          properties:
            message:
              type: string
    """
    product_id = request.args.get("id")
    print("SSS", product_id)
    try:
        product = Product.get_by_id(product_id)
        if not product:
            return APIResponse.respond({"message": "Product does not exist"}, 403)
        return APIResponse.respond(product_schema.dump(product), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)


@product_resources.route("/", methods=["GET"], strict_slashes=False)
@check_jwt
def list_products(user_id, user_role):
    """
    List all products.

    ---
    tags:
      - Products
    security:
      - BearerAuth: []
    responses:
      200:
        description: A list of products.
        schema:
          type: object
          properties:
            products:
              type: array
              items:
                $ref: '#/definitions/Product'  # Use a definition if you have one
      204:
        description: No products found.
        schema:
          type: object
          properties:
            message:
              type: string
      500:
        description: Internal server error.
        schema:
          type: object
          properties:
            message:
              type: string
    """
    try:
        products = Product.get_all()

        if not products:
            return APIResponse.respond({"message": "no products in database"}, 204)
        return APIResponse.respond(products_schema.dump(products), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
