import os
from uuid import uuid4

from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.one_drive import (create_folder, get_public_link, get_token,
                                 upload_file)
from core.libs.response import APIResponse
from core.libs.user_helper import role_required
from core.models.product.product import Product  # Assuming ORM model
from flask import Blueprint, current_app, request
from werkzeug.utils import secure_filename

product_image_resources = Blueprint("product_image_resources", __name__)


@product_image_resources.route("/<sku>/images", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def upload_product_images(user_id, user_role, sku):
    """Upload images for a specific SKU to OneDrive and update DB with public links."""
    files = request.files.getlist("images")
    if len(files) > 5:
        return APIResponse.respond(
            {"error": "You can upload up to 5 images per product"}, 400
        )

    try:
        token = get_token()

        # Ensure /invoices/{sku} folder exists and get folder ID
        sku_folder_id = ensure_nested_folder(token, "invoices", sku)

        public_urls = []
        for file in files:
            if file and allowed_file(file.filename):
                ext = file.filename.rsplit(".", 1)[1].lower()
                unique_name = f"{uuid4().hex}.{ext}"
                temp_path = f"/tmp/{unique_name}"
                file.save(temp_path)

                # Upload file by folder ID
                item_id = upload_file_by_id(
                    access_token=token,
                    folder_id=sku_folder_id,
                    file_path=temp_path,
                    file_name=unique_name,
                )

                # Get public link
                public_url = get_public_link(token, item_id)["link"]["webUrl"]
                public_urls.append(public_url)

                os.remove(temp_path)

        # Save URLs to DB
        product = Product.query.filter_by(sku=sku).first()
        if not product:
            return APIResponse.respond(
                {"error": f"Product with SKU {sku} not found"}, 404
            )

        product.image_url = ",".join(public_urls)
        product.save()

        return APIResponse.respond({"image_urls": public_urls}, 201)

    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)


def upload_file_by_id(access_token, folder_id, file_path, file_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{folder_id}:/{file_name}:/content"
    headers = {"Authorization": f"Bearer {access_token}"}
    with open(file_path, "rb") as f:
        response = requests.put(url, headers=headers, data=f).json()
    return response.get("id")


def allowed_file(filename):
    """Check whether the uploaded file has an allowed extension."""
    allowed = current_app.config.get(
        "ALLOWED_EXTENSIONS", {"jpg", "jpeg", "png", "webp"}
    )
    return "." in filename and filename.rsplit(".", 1)[1].lower() in allowed
