from flask import Blueprint, request
from core.apis.response import APIResponse
from core.libs.exceptions import HDCorpError
from core.models.user.role import Role
from core import app, db
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from .schemas import role_schema, roles_schema


user_role_resources = Blueprint("user_role_resources", __name__)


@user_role_resources.route("/create", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1])
def create(user_id, user_role):
    """
    Create a new user role.

    ---
    tags:
      - User Roles
    security:
      - BearerAuth: []
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              role:
                type: string
                description: The name of the role to create.
    responses:
      200:
        description: Role created successfully.
        content:
          application/json:
            schema:
              type: object
              properties:
                id:
                  type: integer
                role:
                  type: string
      403:
        description: Role already exists.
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
    created_role = request.get_json()["role"]
    if Role.get_by_role(created_role):
        app.logger.warning(f"role: {created_role} already exists")
        return APIResponse.respond({"message": "Role already exisits"}, 403)
    try:
        role = Role(
            role=created_role,
        )
        db.session.add(role)
        db.session.commit()
        return APIResponse.respond(role_schema.dump(role), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@user_role_resources.route("/delete", methods=["DELETE"], strict_slashes=False)
@check_jwt
@role_required([1])
def delete(user_id, user_role):
    """
    Delete a user role by ID.

    ---
    tags:
      - User Roles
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
                description: The ID of the role to delete.
    responses:
      200:
        description: Role deleted successfully.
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
    role = Role.get_by_id(_id=data["id"])
    try:

        db.session.delete(role)
        db.session.commit()
        return APIResponse.respond(
            {
                "message": f"the role: {role.id} was deleted",
            },
            200,
        )
    except Exception as e:
        HDCorpError.server_error(rollback_db=True, error=e)


@user_role_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1])
def list_all(user_id, user_role):
    """
    List all user roles.

    ---
    tags:
      - User Roles
    security:
      - BearerAuth: []
    responses:
      200:
        description: A list of all user roles.
        content:
          application/json:
            schema:
              type: object
              properties:
                roles:  # Changed from 'users' to 'roles'
                  type: array
                  items:
                    $ref: "#definations/UserRole"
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
    roles = Role.get_all()
    if not roles:
        return APIResponse.respond("No users roles in the database", 200)
    try:
        return APIResponse.respond(roles_schema.dump(roles), 200)
    except Exception as e:
        HDCorpError.server_error(rollback_db=False, error=e)
