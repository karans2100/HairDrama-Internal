import os
from datetime import datetime, timedelta
from functools import wraps

import jwt
from core import app
from core.libs.response import APIResponse
from core.models import User
from flask import request


def create_jwt(user_id: int, role: int, is_vendor=False):
    """Creates a JWT token."""
    payload = {}
    if is_vendor:
        payload = {"vendor_id": user_id, "role": "vendor", "exp": (datetime.utcnow() + timedelta(days=30))}
    else:
        payload = {
        "user_id": user_id,
        "role": role,
        "exp": (datetime.utcnow() + timedelta(hours=10)),  # Much shorter expiration.
    }

    print(payload)
    return jwt.encode(
        payload=payload,
        key=os.getenv("FLASK_SECRET_KEY"),
        algorithm="HS256",
    )


def check_jwt(f):
    """Decorator to check token validity for both User and Vendor."""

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

            # Check if it's a Vendor token
            if "vendor_id" in data:
                vendor_id = data["vendor_id"]
                role = data["role"]  # should be 'vendor'
                app.logger.info("Valid Vendor Token")
                return f(vendor_id, role, *args, **kwargs)

            # Otherwise, assume it's a User token
            user = User.get_by_id(_id=data["user_id"])
            if not user:
                app.logger.info("User not found in DB")
                return APIResponse.respond({"message": "User not found"}, 404)

            role = data["role"]
            app.logger.info("Valid User Token")
            return f(user.id, role, *args, **kwargs)

        except jwt.ExpiredSignatureError:
            return APIResponse.respond({"message": "Token has expired"}, 401)
        except jwt.InvalidTokenError:
            return APIResponse.respond({"message": "Invalid token"}, 401)
        except Exception as e:
            app.logger.exception(f"JWT Error: {e}")
            return APIResponse.respond({"message": "Token verification failed"}, 401)

    return decorated
