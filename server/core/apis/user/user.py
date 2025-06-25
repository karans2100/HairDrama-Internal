from core import app, db
from core.apis.user import role
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt, create_jwt
from core.libs.response import APIResponse
from core.libs.user_helper import check_password, hash_password, role_required
from core.models.procurement.vendor import Vendor
from core.models.user import User
from flask import Blueprint, request
from sqlalchemy import update

from .schemas import user_schema, users_schema

user_resources = Blueprint("user_resources", __name__)


@user_resources.route("/login", methods=["POST"], strict_slashes=False)
def login():
    """Authenticate a user and return a JWT token."""
    app.logger.info("Trying to login")
    data = request.get_json()
    user = User.get_by_email(data["email"])
    is_valid = False
    if user:
        password_hash = user.password
        is_valid = check_password(data["password"], password_hash)
    else:
        return APIResponse.respond({"message": "Incorrect email of password"}, 401)

    try:
        if is_valid:
            jwt = create_jwt(user_id=user.id, role=user.role)
            app.logger.info(f"user: {user.id} has logged in.")
            return APIResponse.respond({"token": f"{jwt}"}, 200)
        return APIResponse.respond({"message": "Incorrect email of password"}, 401)

    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@user_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """Create a new user."""
    data = request.get_json()
    user_email = data["email"]
    if User.get_by_email(user_email):
        return APIResponse.respond({"message": "Email already exists"}, 403)
    try:
        user = User(
            email=user_email,
            password=hash_password(data["password"]),
            role=data["role"],
        )
        db.session.add(user)
        db.session.commit()
        return APIResponse.respond(user_schema.dump(user), 200)

    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@user_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """Delete a user by ID."""
    user_id = request.get_json()["id"]
    user = User.get_by_id(user_id)
    if not user:
        return APIResponse.respond({"message": "The user does not exist"}, 403)
    try:
        db.session.delete(user)
        db.session.commit()
        return APIResponse.respond(
            {"message": f"The user({user.email})'s account was deleted"}, 200
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@user_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list_all(user_id, user_role):
    """List all users."""
    users = User.get_all()
    if not users:
        return APIResponse.respond("No user in database", 403)
    try:
        return APIResponse.respond(users_schema.dump(users), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@user_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1])
def edit(user_id, user_role):
    """Edit an existing User."""
    payload = request.get_json()
    user_id = payload["id"]
    if not User.get_by_id(user_id):
        return APIResponse.respond({"message": "User does not exist"}, 403)

    payload.pop("id")
    try:
        user = update(User).where(User.id == user_id).values(payload)
        db.session.execute(user)
        db.session.commit()
        return APIResponse.respond(
            {"message": "User updated successfully"},
            code=200,
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=True, error=e)


@user_resources.route("/checkjwt", methods=["POST"], strict_slashes=False)
@check_jwt
def check_jwt(user_id, user_role):
    """Check if the JWT token is valid."""
    try:
        if user_id and type(user_role) == int():
            return APIResponse.respond(
                {"email": User.get_by_id(user_id).email, "user_role": user_role}, 200
            )
        return APIResponse.respond(
            {"email": Vendor.get_by_id(user_id).code, "user_role": user_role}, 200
        )
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)
