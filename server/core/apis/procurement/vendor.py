from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.vendor import Vendor
from sqlalchemy import update
from .schemas import vendor_schema, vendors_schema

vendor_resources = Blueprint("vendor_resources", __name__)

@vendor_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_all_vendors(user_id, user_role):
    """List all Vendors."""
    try:
        vendor = Vendor.get_all()
        if not vendor:
            return APIResponse.respond({"message": "No Vendor in Database"}, 204)
        return APIResponse.respond(vendors_schema.dump(vendor), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)

@vendor_resources.route("/<int:id>", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def get_vendor_by_id(user_id, user_role, id):
    """Get a vendor using its id."""
    try:
        vendor = Vendor.get_by_id(id)
        if not Vendor:
            return APIResponse.respond({"message": f"No Vendor with ID {id} in Database"}, 204)
        return APIResponse.respond(vendor_schema.dump(vendor), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)

@vendor_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """Create a new vendor."""
    data = request.get_json()
    vendor_code = data["code"]
    phone_number = data["phone_number"]

    if Vendor.get_by_code(vendor_code):
        return APIResponse.respond({"message": f"Vendor Code {vendor_code} already exists."}, 403)
    elif Vendor.get_by_phone_number(phone_number):
        return APIResponse.respond({"message": f"Phone Number {phone_number} already exists."}, 403)
    
    try:
        vendor = Vendor(
            code=vendor_code, 
            phone_number=phone_number,
            created_by=user_id,
            updated_by=user_id
            )
        db.session.add(vendor)
        db.session.commit()
        return APIResponse.respond(vendor_schema.dump(vendor), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)

@vendor_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1])
def edit(user_id, user_role):
    """Edit an existing vendor."""
    data = request.get_json()
    vendor_id = int(data["id"])
    vendor_code = data["code"]
    phone_number = data["phone_number"]

    # Checking if the user is trying to edit to another vendor's data
    db_vendor_code_entry = Vendor.get_by_code(vendor_code)
    db_vendor_phone_number_entry = Vendor.get_by_phone_number(phone_number)

    if not Vendor.get_by_id(vendor_id):
        return APIResponse.respond({"message": f"Vendor {vendor_code} does not exist."}, 403)
    if db_vendor_code_entry:
        if db_vendor_code_entry.id != vendor_id:
            return APIResponse.respond({"message": f"Vendor Code {vendor_code} already exists."}, 403)
    if db_vendor_phone_number_entry:
        if db_vendor_phone_number_entry.id != vendor_id:
            return APIResponse.respond({"message": f"Vendor Phone Number {phone_number} already exists."}, 403)
    
    data.pop("id")
    data["updated_by"] = user_id
    try:
        vendor_update = (
            update(Vendor).where(Vendor.id == vendor_id).values(data)
        )
        db.session.execute(vendor_update)
        db.session.commit()
        return APIResponse.respond({"message": f"Vendor {vendor_code} updated successfully.    "}, 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)

@vendor_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """Delete a vendor."""
    data = request.get_json()
    vendor_code = data["code"]

    vendor = Vendor.get_by_code(vendor_code)

    if not vendor:
        return APIResponse.respond({"message": f"Vendor {vendor_code} does not exists."}, 403)
    
    try:
        db.session.delete(vendor)
        db.session.commit()
        return APIResponse.respond({"message": f"Vendor {vendor_code} is deleted"}, 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)
    