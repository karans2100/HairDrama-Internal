from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.user import User
from .schemas import user_schema, users_schema
from core import db, app
from core.libs.user_helper import check_password, hash_password, role_required
from core.libs.jwt import check_jwt, create_jwt

user_resources = Blueprint("user_resources", __name__)


@user_resources.route("/login", methods=["POST"], strict_slashes=False)
def login():
    """
    Authenticate a user and return a JWT token.

    ---
    tags:
      - Users
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              email:
                type: string
                format: email
              password:
                type: string
    responses:
      200:
        description: JWT token issued on successful login.
        content:
          application/json:
            schema:
              type: object
              properties:
                token:
                  type: string
      401:
        description: Invalid email or password.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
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
        HDCorpError.server_error(rollback_db=False, error=e)


@user_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """
    Create a new user.

    ---
    tags:
      - Users
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required:
              - email
              - password
              - role
            properties:
              email:
                type: string
                format: email
              password:
                type: string
              role:
                type: integer
    responses:
      200:
        description: User created successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                id:
                  type: integer
                email:
                  type: string
                role:
                  type: integer
      403:
        description: Email already exists.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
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
        HDCorpError.server_error(rollback_db=True, error=e)


@user_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """
    Delete a user by ID.

    ---
    tags:
      - Users
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required:
              - id
            properties:
              id:
                type: integer
                description: The ID of the user to delete.
    responses:
      200:
        description: User deleted successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: User does not exist.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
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
        HDCorpError.server_error(rollback_db=True, error=e)


@user_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1])
def list_all(user_id, user_role):
    """
    List all users.

    ---
    tags:
      - Users
    security:
      - BearerAuth: []
    responses:
      200:
        description: A list of all users.
        content:
          application/json:
            schema:
              type: object
              properties:
                users:
                  type: array
                  items:
                    $ref: "#/components/schemas/User"
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
    users = User.get_all()
    if not users:
        return APIResponse.respond("No user in database", 403)
    try:
        return APIResponse.respond(users_schema.dump(users), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)


@user_resources.route("/edit", methods=["PATCH"], strict_slashes=False)
@check_jwt
@role_required([1])
def edit(user_id, user_role):
    """
    Edit an existing User.

    ---
    tags:
      - Users
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              id:
                type: integer
                description: The ID of the User to edit.
              email:
                type: string
                description: email of user.
              role:
                type: integer
                description: role id
    responses:
      200:
        description: User updated successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      403:
        description: User does not exist.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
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
        HDCorpError.server_error(rollback_db=True, error=e)


@user_resources.route("/checkjwt", methods=["POST"], strict_slashes=False)
@check_jwt
def check_jwt(user_id, user_role):
    """
    Check if the JWT token is valid.

    ---
    tags:
      - Users
    security:
      - BearerAuth: []
    responses:
      200:
        description: JWT is valid.
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                user_role:
                  type: integer
      401:
        description: Unauthorized - missing or invalid token.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      500:
        description: Internal server error.
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
    """
    try:
        if user_id and user_role:
            return APIResponse.respond(
                {"email": User.get_by_id(user_id).email, "user_role": user_role}, 200
            )
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
