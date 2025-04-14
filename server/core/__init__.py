from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS
from sqlite3 import Connection as SQLite3Connection
from sqlalchemy import event
from sqlalchemy.engine import Engine
from dotenv import load_dotenv
from flask_marshmallow import Marshmallow
from flask_bcrypt import Bcrypt
from flasgger import Swagger
import os

load_dotenv()
app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY")
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///./store.sqlite3"
app.config["SQLALCHEMY_ECHO"] = False  # TODO read what this is used for
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False  # TODO read what this is used for
app.config["UPLOAD_FOLDER"] = os.getenv("UPLOAD_FOLDER")
CORS(app)

ma = Marshmallow(app)
bcrypt = Bcrypt(app)
db = SQLAlchemy(app)
import core.models

migrate = Migrate(app, db)
swagger = Swagger(
    app,
    config={
        "headers": [],
        "specs": [
            {
                "endpoint": "apispec",
                "route": "/apispec.json",
                "rule_filter": lambda rule: True,  # all rules
                "model_filter": lambda tag: True,  # all models
            }
        ],
        "static_url_path": "/flasgger_static",
        "swagger_ui": True,
        "specs_route": "/swagger/",
    },
)


# to enforce fk in sqllite3
@event.listens_for(Engine, "connect")
def _set_sqlite_pragma(dbapi_connection, connection_record):
    if isinstance(dbapi_connection, SQLite3Connection):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
