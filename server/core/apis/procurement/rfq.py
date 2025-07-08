from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.rfq import RFQ
from core.models.user.user import User
from sqlalchemy import update
from core.models.procurement.sku import Sku
from core.models.procurement.sku_rfq_bifurcation import SkuRFQBifurcation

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
    vendor_code = ", ".join(data["vendor_code"].split(","))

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

        # Adding entry to SKU RFQ Bifurcation Table
        sku_bifurcation_data = data["sku_bifurcation"]
        sku_data = Sku.get_all()
        sku_lookup_map = {item.code: item.id for item in sku_data}
        
        for i in range(0, len(sku_bifurcation_data)):
            sku = sku_bifurcation_data[i]["sku"]
            skuid = sku_lookup_map.get(sku)
            rate = sku_bifurcation_data[i]["rate"]
            qty = sku_bifurcation_data[i]["qty"]
            delivery_date = sku_bifurcation_data[i]["delivery_date"]
            payment_terms = sku_bifurcation_data[i]["payment_terms"]

            sku_bifurcation = SkuRFQBifurcation(
                rfqid=rfqid,
                skuid=skuid,
                rate_suggested=rate,
                qty_suggested=qty,
                delivery_date_suggested=delivery_date,
                payment_terms_suggested=payment_terms,
            )
            db.session.add(sku_bifurcation)
        
        db.session.commit()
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