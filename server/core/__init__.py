import os
import urllib

from dotenv import load_dotenv
from flask import Flask
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_marshmallow import Marshmallow
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

# Basic app configuration
app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY")
app.config["UPLOAD_FOLDER"] = os.getenv("UPLOAD_FOLDER")
app.config["SQLALCHEMY_ECHO"] = False  # Set True for debugging SQL queries
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False  # Suppress warning
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16MB
# MS SQL Server configuration
db_user = os.getenv("MSSQL_USERNAME")
db_pass = os.getenv("MSSQL_PASSWORD")
db_server = os.getenv("MSSQL_SERVER")
db_name = os.getenv("MSSQL_DATABASE")
db_driver = os.getenv("MSSQL_DRIVER", "ODBC Driver 17 for SQL Server")

# Build the connection string with TrustServerCertificate
params = urllib.parse.quote_plus(
    f"DRIVER={db_driver};SERVER={db_server};DATABASE={db_name};"
    f"UID={db_user};PWD={db_pass};TrustServerCertificate=yes"
)
app.config["SQLALCHEMY_DATABASE_URI"] = f"mssql+pyodbc:///?odbc_connect={params}"
print(app.config["SQLALCHEMY_DATABASE_URI"])
# Initialize extensions
CORS(app)
ma = Marshmallow(app)
bcrypt = Bcrypt(app)
db = SQLAlchemy(app)
migrate = Migrate(app, db)

# Import models after initializing db
import core.models
