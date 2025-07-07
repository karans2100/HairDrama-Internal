from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.rfq import RFQ
from core.models.user.user import User
from sqlalchemy import update
from .schemas import rfq_schema, rfqs_schema

rfq_resources = Blueprint("rfq_resources", __name__)

@rfq_resources.route("/all", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_all_rfq(user_id, user_role):
    """List all RFQs."""
    try:
        rfq = RFQ.get_all()
        if not rfq:
            return APIResponse.respond({"message": "No RFQ in the Database"}, 403)
        return APIResponse.respond(rfqs_schema.dump(rfq), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@rfq_resources.route("/new", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_new_rfq(user_id, user_role):
    """List new RFQs."""
    try:
        rfq = RFQ.get_new()
        print(rfq)
        if not rfq:
            return APIResponse.respond({"message": "No RFQ in the Database"}, 403)
        return APIResponse.respond(rfqs_schema.dump(rfq), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@rfq_resources.route("/<int:id>", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def get_rfq(user_id, user_role, id):
    """Get a RFQ with its id."""
    try:
        rfq = RFQ.get_by_id(id)
        if not rfq:
            return APIResponse.respond(
                {"message": f"RFQ with ID {id} is not in Database"}, 204
            )
        return APIResponse.respond(rfq_schema.dump(rfq), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@rfq_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def create(user_id, user_role):
    """Create a new RFQ."""
    data = request.get_json()
    
    due_date = data["due_date"]
    vendor_code_fk = data["vendor_code"].split(",")
    vendor_code_db = []
    for i in range(0, len(vendor_code_fk)):
        vendor_code_db.append(str(User.get_by_name(vendor_code_fk[i].strip()).id))
    vendor_code = ",".join(vendor_code_db)

    try:
        owner_email = User.get_by_id(user_id).email
        owner = owner_email.split("@")[0].split(".")[0]

        rfq = RFQ(
            due_date=due_date,
            vendor_code=vendor_code,
            owner=user_id,
            created_by=user_id,
            updated_by=user_id
        )
        db.session.add(rfq)
        db.session.commit()

        rfqdb = rfq_schema.dump(rfq)
        rfqid = rfqdb["id"]
        print(rfqid)
        return APIResponse.respond(rfq_schema.dump(rfq), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)

@rfq_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1])
def edit(user_id, user_role):
    """Edit an existing RFQ."""
    data = request.get_json()
    rfqid = data["id"]
    
    if not RFQ.get_by_id(rfqid):
        return APIResponse.respond(
            {"message": f"RFQ with ID {rfqid} does not exist."}, 204
        )
    
    due_date = data["due_date"]
    vendor_code = data["vendor_code"]
    vendor_code_arr = vendor_code.split(",").strif()
    vendor_code_fk = []
    for i in range(0, len(vendor_code_arr)):
        vendor_id = User.get_by_name(vendor_code_arr[i])
        if not vendor_id:
            return APIResponse.respond(
                {"message": f"Vendor Code {vendor_code_arr[i]} does not exist."}, 403
            )
        vendor_code_fk.append(vendor_id)