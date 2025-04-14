from flask import jsonify
from flasgger import Swagger
from core import app, db
from core.libs import helpers
from core.libs.exceptions import HDCorpError
from core.apis import ALL_API_ROUTES

# Register all routes
for blueprint, url_prefix in ALL_API_ROUTES:
    app.register_blueprint(blueprint, url_prefix=url_prefix)


@app.route("/", methods=["GET"])
def ready():
    """Health check endpoint."""
    return jsonify({"status": "ready", "time": helpers.get_utc_now()})
