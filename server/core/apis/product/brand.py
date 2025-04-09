from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.product.brand import Brand
from core import app, db
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schemas import product_brand_schema, product_brands_schema


product_brand_resources = Blueprint("product_brand_resources", __name__)


@product_brand_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """
    Create a new product brand.

    ---
    tags:
      - Product Brands
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              name:
                type: string
                description: The name of the product brand.
    responses:
      200:
        description: Product brand created successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                id:
                  type: integer
                name:
                  type: string
      403:
        description: Brand already exists.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
    brand_name = request.get_json()["name"]

    if Brand.get_my_name(brand_name):
        return APIResponse.respond({"message": "brand already exisits"}, 403)

    try:
        brand = Brand(
            name=brand_name,
        )
        db.session.add(brand)
        db.session.commit()
        return APIResponse.respond(product_brand_schema.dump(brand), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_brand_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """
    Delete a product brand by ID.

    ---
    tags:
      - Product Brands
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              id:
                type: integer
                description: The ID of the product brand to delete.
    responses:
      200:
        description: Product brand deleted successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: The brand does not exist.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
    brand_id = request.get_json()["id"]
    brand = Brand.get_by_id(brand_id)

    if not brand:
        return APIResponse.respond(
            {"message": f"The brand: {brand_id} does not exist"}, 403
        )

    try:
        db.session.delete(brand)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"the brand: {brand.name} was deleted"}, 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_brand_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
def list_brand(user_id, user_role):
    try:
        brands = Brand.get_all()
        if not brands:
            return APIResponse.respond({"message": "no brands in database"}, 204)
        return APIResponse.respond(product_brands_schema.dump(brands), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
