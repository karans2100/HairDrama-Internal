from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.sku import Sku
from sqlalchemy import update
from .schemas import sku_schema, skus_schema

sku_resources = Blueprint("sku_resources", __name__)

@sku_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_all_skus(user_id, user_role):
    """List all SKUs"""
    try:
        sku = Sku.get_all()
        if not sku:
            return APIResponse.respond({"message": "No SKU in Database"}, 204)
        return APIResponse.respond(skus_schema.dump(sku), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@sku_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """Create new SKU."""
    data = request.get_json()
    sku_code = data["code"]
    uom = data["uom"]

    if Sku.get_by_code(sku_code):
        return APIResponse.respond({"message": f"SKU Code {sku_code} already exists."}, 403)
    
    try:
        sku = Sku(
            code=sku_code,
            uom=uom,
            created_by=user_id,
            updated_by=user_id
        )
        db.session.add(sku)
        db.session.commit()
        return APIResponse.respond(sku_schema.dump(sku), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)

@sku_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1])
def edit(user_id, user_role):
    """Edit an existing SKU."""
    data = request.get_json()
    sku_id = int(data["id"])
    sku_code = data["code"]

    # Checking if the user is trying to edit another sku's data
    db_sku_code_entry = Sku.get_by_code(sku_code)

    if not Sku.get_by_id(sku_id):
        return APIResponse.respond({"message": f"SKU {sku_code} does not exist."}, 403)
    if db_sku_code_entry:
        if db_sku_code_entry.id != sku_id:
            return APIResponse.respond({"message": f"SKU Code {sku_code} already exists."}, 403)
    
    data.pop("id")
    data["updated_by"] = user_id
    try:
        sku_update = (
            update(Sku).where(Sku.id == sku_id).values(data)
        )
        db.session.execute(sku_update)
        db.session.commit()
        return APIResponse.respond({"message": f"SKU {sku_code} updated successfully."}, 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)

@sku_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """Delete a SKU."""
    data = request.get_json()
    sku_code = data["code"]

    sku = Sku.get_by_code(sku_code)

    if not sku:
        return APIResponse.respond({"message": f"SKU {sku_code} does not exist."}, 403)
    
    try:
        db.session.delete(sku)
        db.session.commit()
        return APIResponse.respond({"message": f"SKU {sku_code} deleted successfully."}, 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)