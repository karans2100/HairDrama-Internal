from flask import Blueprint, request, send_file
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.libs.barcode import mm_to_points, draw_general_label, draw_amazon_label
from reportlab.pdfgen import canvas
import os

product_barcode_resources = Blueprint("product_barcode_resources", __name__)

@product_barcode_resources.route("/print", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def print_barcode(user, role):
    """Print Barcode label of products"""

    data = request.get_json()
    sku = data["sku"]
    price = data["price"]
    productName = data["productName"]
    barcode = data["barcode"]
    category = data["category"]
    barcodetype = data["barcodetype"]
    quantity = data["quantity"]


    filename = "labels.pdf"
    width_mm, height_mm = 60, 30
    width = mm_to_points(width_mm)
    height = mm_to_points(height_mm)

    c = canvas.Canvas(filename, pagesize=(width, height))

    # draw_general_label(c, width, height, "1200", "CLP-023", "1234567890123", "Hair Clips", 2)

    # draw_amazon_label(c, width, height, "Any Demo Product of HDC", "HDC-012", "X006787382799", 2)

    for i in range(0, len(sku)):
        if barcodetype[i] == "general":
            draw_general_label(c, width, height, price[i], sku[i], barcode[i], category[i], quantity[i])
        elif barcodetype[i] == "amazon":
            draw_amazon_label(c, width, height, productName[i], sku[i], barcode[i], quantity[i])

    c.save()

    file_path = os.path.join(os.getcwd(), filename)
    response = send_file(file_path, as_attachment=False, mimetype="application/pdf")

    def delete_file_later():
        # Wait for the response to be fully sent, then delete the file
        import time
        time.sleep(5)
        if os.path.exists(file_path):
            os.remove(file_path)
        else:
            print(f"File {file_path} not found for deletion.")

    # Start a new thread to delete the file after sending the response
    from threading import Thread
    thread = Thread(target=delete_file_later)
    thread.start()

    return response