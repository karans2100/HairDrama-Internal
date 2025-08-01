from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.pr import PR
from core.models.procurement.sku_pr_bifurcation import SkuPRBifurcation
from sqlalchemy import update
from .schemas import pr_schema, prs_schema

pr_resources = Blueprint("pr_resources", __name__)

@pr_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list(user_id, user_role):
    """List all PRs."""
    try:
        pr = PR.get_all()
        if not pr:
            return APIResponse.respond({"message": "No PR in the database"}, 204)
        return APIResponse.respond(prs_schema.dump(pr), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)