from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.pr import PR
from core.models.procurement.sku_pr_bifurcation import SkuPRBifurcation
from core.models.user.user import User
from core.libs.helpers import get_today_date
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

@pr_resources.route("/<int:id>", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def get_pr(user_id, user_role, id):
    """Get a PR with its id."""
    try:
        pr = PR.get_by_id(id)
        if not pr:
            return APIResponse.respond({"message": f"PR with ID {id} is not found in the Database"}, 204)
        return APIResponse.respond(pr_schema.dump(pr), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@pr_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """Create a new PR."""
    data = request.get_json()

    remarks = data["remarks"]

    try:
        # Getting owner name
        premail = User.get_by_id(user_id).email
        prowner = premail.split("@")[0].split(".")[0]

        # Adding entry to PR Table
        pr = PR(
            owner=user_id,
            date=get_today_date(),
            is_new=True,
            remarks=remarks,
            created_by=user_id,
            updated_by=user_id,
        )
        db.session.add(pr)
        db.session.commit()

        prdb = pr_schema.dump(pr)
        prid = prdb["id"]
        print(prid)
        
        # Adding entry to Sku PR Bifurcation Table
       
        return APIResponse.respond(prdb, 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)