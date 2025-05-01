import os
from uuid import uuid4

from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.response import APIResponse
from core.libs.user_helper import role_required
from flask import Blueprint, current_app, request, send_from_directory
from werkzeug.utils import secure_filename

product_image_resources = Blueprint("product_image_resources", __name__)


@product_image_resources.route(
    "/<product_id>/images", methods=["POST"], strict_slashes=False
)
@check_jwt
@role_required([1, 2])
def upload_product_images(
    user_id,
    user_role,
    product_id,
):
    """Upload images for a specific product."""
    files = request.files.getlist("images")
    if len(files) > 5:
        return APIResponse.respond(
            {"error": "You can upload up to 5 images per product"}, 400
        )
    try:
        saved_urls = []
        for file in files:
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                ext = filename.rsplit(".", 1)[1].lower()
                unique_name = f"{product_id}_{uuid4().hex}.{ext}"
                filepath = f'core/{current_app.config["UPLOAD_FOLDER"]}/{unique_name}'
                file.save(filepath)
                saved_urls.append(f"/product/image/uploads/{unique_name}")
        return APIResponse.respond({"image_urls": saved_urls}, 201)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)


@product_image_resources.route(
    "/<product_id>/images", methods=["GET"], strict_slashes=False
)
def get_product_images(product_id):
    """Retrieve URLs of all images associated with a specific product."""
    image_urls = []
    for filename in os.listdir(current_app.config["UPLOAD_FOLDER"]):
        if filename.startswith(f"{product_id}_"):
            image_urls.append(f"/product/image/uploads/{filename}")
    return APIResponse.respond({"image_urls": image_urls}, 200)


@product_image_resources.route(
    "/uploads/<filename>", methods=["GET"], strict_slashes=False
)
def serve_uploaded_file(filename):
    """Serve an uploaded image file by filename."""
    upload_folder = current_app.config["UPLOAD_FOLDER"]
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename)


def allowed_file(filename):
    """Check whether the uploaded file has an allowed extension."""
    allowed = current_app.config.get(
        "ALLOWED_EXTENSIONS", {"jpg", "jpeg", "png", "webp"}
    )
    return "." in filename and filename.rsplit(".", 1)[1].lower() in allowed
