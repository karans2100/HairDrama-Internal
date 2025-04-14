from flask import jsonify
from flasgger import Swagger
from sqlalchemy.exc import IntegrityError
from werkzeug.exceptions import HTTPException

from core import app, db
from core.libs import helpers
from core.libs.exceptions import HDCorpError

from core.apis.user.user import user_resources
from core.apis.user.role import user_role_resources
from core.apis.product.hsn import hsn_resources
from core.apis.product.product import product_resources
from core.apis.product.size import product_size_resources
from core.apis.product.category.category import product_category_resources
from core.apis.product.category.sub_category import product_sub_category_resources
from core.apis.product.brand import product_brand_resources

app.register_blueprint(user_resources, url_prefix="/user")
app.register_blueprint(user_role_resources, url_prefix="/user/role")
app.register_blueprint(hsn_resources, url_prefix="/hsn")
app.register_blueprint(product_resources, url_prefix="/product")
app.register_blueprint(product_size_resources, url_prefix="/product/size")
app.register_blueprint(product_brand_resources, url_prefix="/product/brand")
app.register_blueprint(product_category_resources, url_prefix="/product/category")
app.register_blueprint(
    product_sub_category_resources, url_prefix="/product/category_sub"
)


@app.route("/", methods=["GET"])
def ready():
    """Ready method used to check if the server is up."""
    return jsonify({"status": "ready", "time": helpers.get_utc_now()})
