from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.product.category import productCategory, productSubCategory
from core import db
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schema import product_category_schema, product_categories_schema
from core.apis.response import APIResponse
from sqlalchemy import update

product_category_resources = Blueprint("product_category_resources", __name__)


@product_category_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """
    Create a new product category.

    ---
    tags:
      - Product Categories
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              code:
                type: string
                description: The code of the product category.
              description:
                type: string
                description: The description of the product category.
    responses:
      200:
        description: Product category created successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                id:
                  type: integer
                code:
                  type: string
                description:
                  type: string
      403:
        description: Category code already exists.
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
    payload = request.get_json()
    code = payload["code"]
    if productCategory.get_by_code(code):
        return APIResponse.respond({"message": f"code: {code} already exists"}, 403)
    try:
        product_category = productCategory(
            code=code,
            description=payload["description"],
            created_by=user_id,
            updated_by=user_id,
        )
        db.session.add(product_category)
        db.session.commit()
        return APIResponse.respond(product_category_schema.dump(product_category), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_category_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def edit(user_id, user_role):
    """
    Edit an existing product category.

    ---
    tags:
      - Product Categories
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
                description: The ID of the product category to edit.
              code:
                type: string
                description: The code of the product category.
              description:
                type: string
                description: The description of the product category.
    responses:
      200:
        description: Product category updated successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: Product category does not exist.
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
    payload = request.get_json()
    product_category_id = payload["id"]
    if not productCategory.get_by_id(product_category_id):
        return APIResponse.respond({"message": "Product Category does not exist"}, 403)

    payload.pop("id")
    payload["updated_by"] = user_id
    try:
        prdouct_category_update = (
            update(productCategory)
            .where(productCategory.id == product_category_id)
            .values(payload)
        )
        db.session.execute(prdouct_category_update)
        db.session.commit()
        return APIResponse.respond(
            {"message": "Product category updated successfully"},
            code=200,
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_category_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def delete(user_id, user_role):
    """
    Delete a product category.

    ---
    tags:
      - Product Categories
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
                description: The ID of the product category to delete.
    responses:
      200:
        description: Product category deleted successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: Product category does not exist or has subcategories.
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
    product_category_id = request.get_json()["id"]
    product_category = productCategory.get_by_id(product_category_id)
    if productSubCategory.get_by_category(category_id=product_category_id):
        return APIResponse.respond(
            {
                "message": f"product category: {product_category.code} has sub categories, remove them before deleting the category"
            },
            403,
        )

    try:
        if not product_category:
            return APIResponse.respond(
                {"message": "Product Category does not exist"}, 403
            )
        db.session.delete(product_category)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"product category: {product_category.code} is deleted"}, 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_category_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
def list_category(user_id, user_role):
    try:
        categories = productCategory.get_all()

        if not categories:
            return APIResponse.respond({"message": "no Categories in database"}, 204)
        return APIResponse.respond(product_categories_schema.dump(categories), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
