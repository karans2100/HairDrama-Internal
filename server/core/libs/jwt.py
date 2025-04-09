import jwt
from functools import wraps
from flask import request
from core.models import User
from core.apis.response import APIResponse
from datetime import datetime, timedelta
from core import app
import os


def create_jwt(user_id: int, role: int):
    """Creates a JWT token."""
    return jwt.encode(
        payload={
            "user_id": user_id,
            "role": role,
            "exp": (
                datetime.utcnow() + timedelta(hours=10)
            ),  # Much shorter expiration.
        },
        key=os.getenv("FLASK_SECRET_KEY"),
        algorithm="HS256",
    )


def check_jwt(f):
    """Decorator to check token validity."""

    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        authorization_header = request.headers.get("Authorization")

        if authorization_header:
            try:
                token = authorization_header.split()[1]
            except IndexError:
                app.logger.info("Token invalid format")
                return APIResponse.respond({"message": "Invalid token format"}, 401)

        if not token:
            app.logger.info("Token is missing")
            return APIResponse.respond({"message": "Token is missing"}, 403)

        try:
            data = jwt.decode(
                token,
                os.getenv("FLASK_SECRET_KEY"),
                algorithms=["HS256"],
            )
            user = User.get_by_id(_id=data["user_id"]).id
            role = data["role"]
            app.logger.info("valid Token")
            return f(user, role, *args, **kwargs)

        except jwt.ExpiredSignatureError:
            return APIResponse.respond({"message": "Token has expired"}, 401)
        except jwt.InvalidTokenError:
            return APIResponse.respond({"message": "Invalid token"}, 401)
        except jwt.DecodeError:
            return APIResponse.respond({"message": "Invalid token encoding"}, 401)
        except Exception as e:
            app.logger.exception(f"JWT Error: {e}")
            return APIResponse.respond({"message": "Token verification failed"}, 401)

    return decorated
