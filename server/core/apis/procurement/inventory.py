from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.inventory import Inventory
from sqlalchemy import text
from  .schemas import inventory_schema, inventorys_schema
import pandas as pd

def format_quantity(value):
    if pd.isna(value) or str(value).strip() == "":
        return None
    else:
        return float(str(value).split(" ")[0])

def format_value(value):
    if pd.isna(value) or str(value).strip() == "":
        return None
    else:
        return float(value)

inventory_resources = Blueprint("inventory_resources", __name__)

@inventory_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def list(user_id, user_role):
    """List all Inventory data."""
    try:
        inventory = Inventory.get_all()
        if not inventory:
            return APIResponse.respond({"message": "No Inventory in Database"}, 204)
        return APIResponse.respond(inventorys_schema.dump(inventory), 200)
    except Exception as e:
        HDCoError.server_error(rollback_db=False, error=e)

@inventory_resources.route("/bulk", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def bulk_upload(user_id, user_role):
    """Bulk Upload Inventory data."""
    files = request.files
    if "file" not in files:
        return APIResponse.respond({"message": "No file was uploaded"}, 400)
    
    file = files["file"]
    filename = file.filename.lower()
    if filename.endswith(".xlsx"):
        df = pd.read_excel(file, header=None, skiprows=9)
    elif filename.endswith(".csv"):
        df = pd.read_csv(file, header=None, skiprows=9)
    else:
        return APIResponse.respond({"message": "Unsupported file format"}, 400)
    
    # Delete all rows before insertion
    try:
        db.session.execute(text(f"TRUNCATE TABLE {Inventory.__tablename__} RESTART IDENTITY;"))
        db.session.commit()
        print("Successfully deleted all Inventory data")
    except Exception as e:
        return HDCoError.server_error(rollback_db=True, error=e)
    
    BATCH_SIZE = 100
    total_rows = len(df)
    imported_count = 0

    for i in range(0, total_rows, BATCH_SIZE):
        batch_df = df.iloc[i: i + BATCH_SIZE]

        inventory_items = []
        for _, row in batch_df.iterrows():
            try:
                if "Grand Total" in row[0]:
                    continue
                item = Inventory(
                    sku=row[0],
                    total_quantity=format_quantity(row[2]),
                    quantity_30_days=format_quantity(row[3]),
                    value_30_days=format_value(row[4]),
                    quantity_30_60_days=format_quantity(row[5]),
                    value_30_60_days=format_value(row[6]),
                    quantity_60_90_days=format_quantity(row[7]),
                    value_60_90_days=format_value(row[8]),
                    quantity_90_180_days=format_quantity(row[9]),
                    value_90_180_days=format_value(row[10]),
                    quantity_180_365_days=format_quantity(row[11]),
                    value_180_365_days=format_value(row[12]),
                    quantity_365_days=format_quantity(row[13]),
                    value_365_days=format_value(row[14]),
                    quantity_negative_stock=format_quantity(row[15]),
                )
                inventory_items.append(item)
            except Exception as e:
                HDCoError.server_error(f"Error Processing Row: {i + _ + 1}: {e}")
        
        if inventory_items:
            try:
                db.session.add_all(inventory_items)
                db.session.commit()
                imported_count += len(inventory_items)
                print(f"Imported {imported_count} items successfully")
            except Exception as e:
                HDCoError.server_error(rollback_db=True, error=e)
    
    return APIResponse.respond({"message": "Inventory updated successfully!"}, 200)