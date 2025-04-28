from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.models.product.tag import Tag
from core.models.product.product import Product, ProductTag
from core import db
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schemas import product_tag_schema, product_tags_schema, tag_schema, tags_schema, product_schema
from sqlalchemy.orm import joinedload
from sqlalchemy import update

product_tag_resources = Blueprint("product_tag_resources", __name__)


@product_tag_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """Create a new tag."""
    payload = request.get_json()
    name = payload["name"]
    if Tag.get_by_name(name):
        return APIResponse.respond({"message": f"name: {name} already exists"}, 403)
    try:
        product_tag = Tag(
            name=name,
            created_by=user_id,
            updated_by=user_id,
        )
        db.session.add(product_tag)
        db.session.commit()
        return APIResponse.respond(tag_schema.dump(product_tag), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_tag_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def edit(user_id, user_role):
    """Edit an existing tag."""
    payload = request.get_json()
    product_tag_id = payload["id"]
    if not Tag.get_by_id(product_tag_id):
        return APIResponse.respond({"message": "tag does not exist"}, 403)
    payload.pop("id")
    payload["updated_by"] = user_id
    try:
        prdouct_tag_update = update(Tag).where(Tag.id == product_tag_id).values(payload)
        db.session.execute(prdouct_tag_update)
        db.session.commit()
        return APIResponse.respond(
            {"message": "tag updated successfully"},
            code=200,
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_tag_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def delete(user_id, user_role):
    """Delete a tag."""
    product_tag_id = request.get_json()["id"]
    tag = tag.get_by_id(product_tag_id)
    # TODO check wheather a product has this tag if yes return error
    # if productSubCategory.get_by_category(category_id=product_tag_id):
    #     return APIResponse.respond(
    #         {
    #             "message": f"product category: {tag.code} has sub categories, remove them before deleting the category"
    #         },
    #         403,
    #     )
    try:
        if not tag:
            return APIResponse.respond({"message": "tag does not exist"}, 403)
        db.session.delete(tag)
        db.session.commit()
        return APIResponse.respond({"message": f"tag: {tag.code} is deleted"}, 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_tag_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
def list_tag(user_id, user_role):
    """List all tags."""
    try:
        tag = Tag.get_all()
        if not tag:
            return APIResponse.respond({"message": "no tag in database"}, 204)
        print(tags_schema.dump(tag))
        return APIResponse.respond(tags_schema.dump(tag), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@product_tag_resources.route("/assign-tags", methods=["POST"])
@check_jwt
@role_required([1, 2])
def assign_tags(user_id, user_role):
    """Assign new tags to m2m field product-tags."""
    payload = request.get_json()

    product_id = payload.get("product_id")
    tag_ids = payload.get("tag_ids")

    if not product_id or not isinstance(tag_ids, list):
        return APIResponse.respond({"error": "Invalid input"}, 400)

    product = Product.get_by_id(product_id)
    if not product:
        return APIResponse.respond({"error": "Product not found"}, 404)

    tags = Tag.query.filter(Tag.id.in_(tag_ids)).all()
    if len(tags) != len(tag_ids):
        return APIResponse.respond({"error": "One or more tag_ids are invalid"}, 400)
    try:
        product.tags.extend(tags)  # Add new tags
        db.session.commit()

        return APIResponse.respond(
            {"message": "Tags assigned to product successfully"}, 200
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_tag_resources.route("/remove-tags", methods=["DELETE"])
@check_jwt
@role_required([1, 2])
def remove_tags(user_id, user_role):
    """Remove tags to m2m field product-tags."""
    data = request.get_json()

    product_id = data.get("product_id")
    tag_ids = data.get("tag_ids")

    if not product_id or not isinstance(tag_ids, list):
        return APIResponse.respond({"error": "Invalid input"}, 400)

    product = Product.query.get(product_id)
    if not product:
        return APIResponse.respond({"error": "Product not found"}, 404)

    original_count = len(product.tags)
    product.tags = [tag for tag in product.tags if tag.id not in tag_ids]
    try:
        if len(product.tags) == original_count:
            return APIResponse.respond(
                {"message": "No tags removed (none matched)"}, 200
            )

        db.session.commit()
        return APIResponse.respond(
            {"message": "Tags removed from product successfully"}, 200
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@product_tag_resources.route("/<int:product_id>", methods=["GET"], strict_slashes=False)
@check_jwt
def get_tags_for_product(user_id, user_role, product_id):
    """List all tags to m2m field product-tags."""
    # product = Product.query.get(product_id)
    product = Product.query.options(
        joinedload(Product.tag_links).joinedload(ProductTag.tag)
    ).get(product_id)
    print(product_schema.dump(product))
    if not product:
        return APIResponse.respond({"error": "Product not found"}, 404)

    tags = [{"id": tag.id, "name": tag.name} for tag in product.tags]

    return APIResponse.respond(
        {"product_id": product.id, "product_name": product.name, "tags": tags},
        200,
    )
