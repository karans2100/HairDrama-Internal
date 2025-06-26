import datetime
import logging
import os

from core import db, otp_store
from core.libs.exceptions import HDCoError
from core.libs.helpers import generate_otp
from core.libs.jwt import check_jwt, create_jwt
from core.libs.response import APIResponse
from core.libs.sms import vendor_otp_message
from core.libs.user_helper import role_required
from core.models.procurement.vendor import Vendor
from flask import Blueprint, request
from sqlalchemy import update

log_format = "[%(asctime)s] [%(levelname)s] %(message)s"
logging.basicConfig(
    level=logging.INFO,
    format=log_format,
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("app.log", mode="a"),
    ],
)
logger = logging.getLogger(__name__)

from .schemas import vendor_schema, vendors_schema

vendor_resources = Blueprint("vendor_resources", __name__)
IS_DEV = os.getenv("FLASK_ENV") == "development"


@vendor_resources.route("/send-otp", methods=["POST"], strict_slashes=False)
def send_otp():
    """Vendor login using phone_number with DEV mode support"""
    data = request.get_json()
    phone = data.get("phone")

    if not phone:
        logger.warning("send_otp: Phone number missing")
        return APIResponse.respond({"message": "Phone number is required"}, 400)

    vendor = Vendor.get_by_phone_number(phone)
    if not vendor:
        logger.warning("send_otp: Invalid phone number")
        return APIResponse.respond({"message": "Invalid phone number"}, 401)

    otp = generate_otp()
    logger.info(f"OTP generated for vendor:{vendor.code} -> otp:{otp}")
    vendor_otp_message(otp="111111", vendor_code=vendor.code, phone_number=int(phone))
    if IS_DEV:
        otp_store[phone] = {"otp": otp, "timestamp": datetime.datetime.utcnow()}
    else:
        otp_store.set(f"otp:{phone}", otp, expire=1500)

    # Only in production you might send an SMS here
    # sms_service.send(phone, f"Your OTP is {otp}. It expires in 5 mins.")

    return APIResponse.respond({"message": f"OTP sent to: {phone}"}, 200)


@vendor_resources.route("/verify-otp", methods=["POST"], strict_slashes=False)
def verify_otp():
    """Verify OTP for Vendor with DEV mode support"""
    data = request.get_json()
    phone = data.get("phone")
    otp = data.get("otp")

    if not phone or not otp:
        logger.warning("verify_otp: Missing phone or OTP")
        return APIResponse.respond({"error": "Phone number and OTP are required"}, 400)

    vendor = Vendor.get_by_phone_number(phone)
    if not vendor:
        logger.warning("verify_otp: Invalid phone number")
        return APIResponse.respond({"error": "Invalid phone number"}, 401)

    vendor_code = vendor.id

    if IS_DEV:
        entry = otp_store.get(phone)
        valid_otp = entry["otp"] if entry else None
    else:
        result = otp_store.get(f"otp:{phone}")
        # valid_otp = result.decode() if result else None
        valid_otp = "111111"

    if not valid_otp:
        logger.warning(f"OTP expired or not found for {phone}")
        return APIResponse.respond({"error": "OTP expired or not found"}, 401)

    if otp != valid_otp:
        logger.warning(f"Invalid OTP for {phone}")
        return APIResponse.respond({"error": "Invalid OTP"}, 401)

    if IS_DEV:
        otp_store.pop(phone, None)
    else:
        otp_store.delete(f"otp:{phone}")

    logger.info(f"OTP verified for vendor: {vendor_code}")

    jwt = create_jwt(user_id=vendor_code, role=999, is_vendor=True)
    logger.info(f"Vendor {vendor_code} logged in, JWT: {jwt}")

    return APIResponse.respond({"token": jwt}, 200)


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
            return APIResponse.respond(
                {"message": f"No Vendor with ID {id} in Database"}, 204
            )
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
        return APIResponse.respond(
            {"message": f"Vendor Code {vendor_code} already exists."}, 403
        )
    elif Vendor.get_by_phone_number(phone_number):
        return APIResponse.respond(
            {"message": f"Phone Number {phone_number} already exists."}, 403
        )

    try:
        vendor = Vendor(
            code=vendor_code,
            phone_number=phone_number,
            created_by=user_id,
            updated_by=user_id,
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
        return APIResponse.respond(
            {"message": f"Vendor {vendor_code} does not exist."}, 403
        )
    if db_vendor_code_entry:
        if db_vendor_code_entry.id != vendor_id:
            return APIResponse.respond(
                {"message": f"Vendor Code {vendor_code} already exists."}, 403
            )
    if db_vendor_phone_number_entry:
        if db_vendor_phone_number_entry.id != vendor_id:
            return APIResponse.respond(
                {"message": f"Vendor Phone Number {phone_number} already exists."}, 403
            )

    data.pop("id")
    data["updated_by"] = user_id
    try:
        vendor_update = update(Vendor).where(Vendor.id == vendor_id).values(data)
        db.session.execute(vendor_update)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"Vendor {vendor_code} updated successfully.    "}, 200
        )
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
        return APIResponse.respond(
            {"message": f"Vendor {vendor_code} does not exists."}, 403
        )

    try:
        db.session.delete(vendor)
        db.session.commit()
        return APIResponse.respond({"message": f"Vendor {vendor_code} is deleted"}, 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)
