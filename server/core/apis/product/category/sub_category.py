from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.product.category.sub_category import productSubCategory
from core import db
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schema import product_sub_category_schema, product_sub_categories_schema
from core.apis.response import APIResponse
from sqlalchemy import update


product_sub_category_resources = Blueprint("product_sub_category_resources", __name__)


@product_sub_category_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """
    Create a new product sub-category.

    ---
    tags:
      - Product Sub-Categories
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
                description: The code of the product sub-category.
              description:
                type: string
                description: The description of the product sub-category.
              category_id:
                type: integer
                description: The ID of the parent category.
    responses:
      200:
        description: Product sub-category created successfully.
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
                category_id:
                  type: integer
      403:
        description: Sub-category code already exists.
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
    print(payload)
    code = payload["code"]
    a = productSubCategory.get_by_code(code)
    if productSubCategory.get_by_code(code):
        return APIResponse.respond({"message": f"code: {code} already exists"}, 403)
    try:
        product_sub_category = productSubCategory(
            code=code,
            description=payload["description"],
            category_id=payload["category_id"],
            created_by=user_id,
            updated_by=user_id,
        )
        db.session.add(product_sub_category)
        db.session.commit()
        return APIResponse.respond(
            product_sub_category_schema.dump(product_sub_category), 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_sub_category_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def edit(user_id, user_role):
    """
    Edit an existing product sub-category.

    ---
    tags:
      - Product Sub-Categories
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
                description: The ID of the product sub-category to edit.
              code:
                type: string
                description: The code of the product sub-category.
              description:
                type: string
                description: The description of the product sub-category.
              category_id:
                type: integer
                description: The ID of the parent category.
    responses:
      200:
        description: Product sub-category updated successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: Product sub-category does not exist.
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
    product_sub_category_id = payload["id"]
    if not productSubCategory.get_by_id(product_sub_category_id):
        return APIResponse.respond(
            {"message": "Product sub category does not exist"}, 403
        )

    payload.pop("id")
    payload["updated_by"] = user_id
    try:
        prdouct_category_update = (
            update(productSubCategory)
            .where(productSubCategory.id == product_sub_category_id)
            .values(payload)
        )
        db.session.execute(prdouct_category_update)
        db.session.commit()
        return APIResponse.respond(
            {"message": "Product sub category updated successfully"}, 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_sub_category_resources.route(
    "/delete", methods=["DELETE"], strict_slashes=False
)
@check_jwt
@role_required([1, 2])
def delete(user_id, user_role):
    """
    Delete a product sub-category.

    ---
    tags:
      - Product Sub-Categories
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
                description: The ID of the product sub-category to delete.
    responses:
      200:
        description: Product sub-category deleted successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: Product sub-category does not exist.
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
    product_sub_category_id = request.get_json()["id"]
    product_sub_category = productSubCategory.get_by_id(product_sub_category_id)
    try:
        if not product_sub_category:
            return APIResponse.respond({"message": "Product does not exist"}, 403)
        db.session.delete(product_sub_category)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"product sub category: {product_sub_category.id} is deleted"},
            200,
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@product_sub_category_resources.route("/list", methods=["POST"], strict_slashes=False)
@check_jwt
def list_sub_category(user_id, user_role):
    try:
        sub_categories = productSubCategory.get_by_category(
            request.get_json()["category_id"]
        )
        if not sub_categories:
            return APIResponse.respond(
                {"message": "no Sub Categories in database"}, 204
            )
        return APIResponse.respond(
            product_sub_categories_schema.dump(sub_categories), 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)


@product_sub_category_resources.route("/all", methods=["POST"], strict_slashes=False)
@check_jwt
def all_sub_category(user_id, user_role):
    try:
        sub_categories = productSubCategory.get_all()
        if not sub_categories:
            return APIResponse.respond(
                {"message": "no Sub Categories in database"}, 204
            )
        return APIResponse.respond(
            product_sub_categories_schema.dump(sub_categories), 200
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
