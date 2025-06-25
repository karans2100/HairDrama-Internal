import os
import urllib

from dotenv import load_dotenv
from flask import Flask
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_marshmallow import Marshmallow
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from pymemcache.client import base

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

# Basic app configuration
app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY")
app.config["UPLOAD_FOLDER"] = os.getenv("UPLOAD_FOLDER")
app.config["SQLALCHEMY_ECHO"] = False  # Set True for debugging SQL queries
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False  # Suppress warning
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16MB

db_variant = os.getenv("DB_VARIANT").lower()

IS_DEV = os.getenv("FLASK_ENV") == "development"

if IS_DEV:
    otp_store = {}  # Simple Python dict for dev
else:
    from pymemcache.client import base

    MEMCACHED_HOST = os.getenv("MEMCACHED_HOST", "localhost")
    MEMCACHED_PORT = int(os.getenv("MEMCACHED_PORT", 11211))
    otp_store = base.Client((MEMCACHED_HOST, MEMCACHED_PORT))

if db_variant == "mssql":
    # MSSQL config
    db_user = os.getenv("DB_USERNAME")
    db_pass = os.getenv("DB_PASSWORD")
    db_server = os.getenv("DB_HOST")
    db_name = os.getenv("DB_DATABASE")
    db_driver = os.getenv("MSSQL_DRIVER", "ODBC Driver 17 for SQL Server")

    params = urllib.parse.quote_plus(
        f"DRIVER={db_driver};SERVER={db_server};DATABASE={db_name};"
        f"UID={db_user};PWD={db_pass};TrustServerCertificate=yes"
    )
    app.config["SQLALCHEMY_DATABASE_URI"] = f"mssql+pyodbc:///?odbc_connect={params}"

elif db_variant == "postgres":
    # PostgreSQL config
    pg_user = os.getenv("PG_USER")
    pg_pass = os.getenv("PG_PASSWORD")
    pg_host = os.getenv("PG_HOST")
    pg_db = os.getenv("PG_DATABASE")
    pg_port = os.getenv("PG_PORT", "5432")

    app.config["SQLALCHEMY_DATABASE_URI"] = (
        f"postgresql://{pg_user}:{pg_pass}@{pg_host}:{pg_port}/{pg_db}"
    )

else:
    raise ValueError("Unsupported DB_VARIANT. Use 'mssql' or 'postgres'.")

# Initialize extensions
CORS(app)
ma = Marshmallow(app)
bcrypt = Bcrypt(app)
db = SQLAlchemy(app)
migrate = Migrate(app, db)

# Import models after initializing db
import core.models
