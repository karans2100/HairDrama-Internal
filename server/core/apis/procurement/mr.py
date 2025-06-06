from flask import Blueprint
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.mr import MR
from .schemas import mr_schema, mrs_schema

mr_resources = Blueprint("mr_resources", __name__)

@mr_resources.route("/all", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_all_mrs(user_id, user_role):
    """List all MRs."""
    try:
        mr = MR.get_all()
        if not mr:
            return APIResponse.respond({"message": "No MR in Database"}, 204)
        return APIResponse.respond(mrs_schema.dump(mr), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)
    
@mr_resources.route("/new", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_new_mrs(user_id, user_role):
    """List New MRs which are not yet approved."""
    try:
        mr = MR.get_new_mrs()
        if not mr:
            return APIResponse.respond({"message": "No MR in Database"}, 204)
        return APIResponse.respond(mrs_schema.dump(mr), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)