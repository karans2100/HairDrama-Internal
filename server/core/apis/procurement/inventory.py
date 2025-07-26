from core import db
from flask import Blueprint, request
from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.libs.jwt import check_jwt
from core.libs.user_helper import role_required
from core.models.procurement.inventory import Inventory
from sqlalchemy import text

from core.libs.memory import detailed_memory_monitor
from  .schemas import inventorys_schema
import pandas as pd

import tracemalloc
import psutil
import os
import gc


def log_memory_usage(label=""):
    process = psutil.Process(os.getpid())
    mem = process.memory_info().rss / (1024 * 1024)  # in MB
    print(f"[MEMORY] {label} - RSS Memory Usage: {mem:.2f} MB")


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

def format_value_add(value):
    if pd.isna(value) or str(value).strip() == "":
        return 0
    else:
        return round(float(value), 2)

inventory_resources = Blueprint("inventory_resources", __name__)

@inventory_resources.route("/list", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
@detailed_memory_monitor
def list(user_id, user_role):
    """List all Inventory data."""
    try:
        inventory = Inventory.get_all()
        if not inventory:
            return APIResponse.respond({"message": "No Inventory in Database"}, 204)
        return APIResponse.respond(inventorys_schema.dump(inventory), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@inventory_resources.route("/skus", methods=["GET"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def get_by_sku(user_id, user_role):
    """Gives inventory of a list of Skus."""
    try:
        sku_list = request.args.get("skus", "")
        skus = [s.strip() for s in sku_list.split(",") if s.strip()]

        if not skus:
            return APIResponse.respond({"message": "No SKUs provided"}, 400)
        
        inventory = Inventory.get_by_skus(skus)
        if not inventory:
            return APIResponse.respond({"message": "No Inventory in Database"}, 204)
        return APIResponse.respond(inventorys_schema.dump(inventory), 200)
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

@inventory_resources.route("/bulk", methods=["POST"], strict_slashes=False)
@check_jwt
@role_required([1, 2])
def bulk_upload(user_id, user_role):
    """Bulk Upload Inventory data."""
    tracemalloc.start()
    log_memory_usage("Start of bulk_upload")

    files = request.files
    if "file" not in files:
        return APIResponse.respond({"message": "No file was uploaded"}, 400)
    
    file = files["file"]
    filename = file.filename.lower()
    if filename.endswith(".xlsx"):
        df = pd.read_excel(file, header=None, skiprows=7)
    elif filename.endswith(".csv"):
        df = pd.read_csv(file, header=None, skiprows=7)
    else:
        return APIResponse.respond({"message": "Unsupported file format"}, 400)
    
    if df.empty:
        return APIResponse.respond({"message": "Uploaded file is empty."}, 400)

    header_row_series = df.iloc[0] # Get the first row as a Pandas Series

    # Define expected headers and their corresponding indices
    expected_headers = {
        2: "Total",
        3: "(< 30 days )",
        5: "30 to 60 days",
        7: "60 to 90 days",
        9: "90 to 180 days",
        11: "180 to 365 days",
        13: "(> 365 days )",
        15: "Negative Stock"
    }

    # --- Check for Index/Column Existence First ---
    # Find the maximum index we need to check
    max_required_index = max(expected_headers.keys())

    # Check if the header_row_series has enough elements
    if len(header_row_series) <= max_required_index:
        # If not, it means an index like 7 or 15 would cause an error
        return APIResponse.respond(
            {"message": f"Wrong File Structure: Expected at least {max_required_index + 1} columns in the header, but found {len(header_row_series)}."},
            422
        )

    # --- Validate Header Content ---
    mismatched_headers = []
    for index, expected_value in expected_headers.items():
        actual_value = header_row_series.iloc[index] 
        if str(actual_value).strip() != expected_value:
            mismatched_headers.append(f"Column {index}: Expected '{expected_value}', Found '{actual_value}'")

    if mismatched_headers:
        return APIResponse.respond(
            {"message": "Wrong File Structure: Header mismatch. Details: " + "; ".join(mismatched_headers)},
            422
        )
    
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

    for i in range(2, total_rows, BATCH_SIZE):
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
                    total_value=round(format_value_add(row[4])+format_value_add(row[6])+format_value_add(row[8])+format_value_add(row[10])+format_value_add(row[12])+format_value_add(row[14]), 2)
                )
                inventory_items.append(item)
            except Exception as e:
                return HDCoError.server_error(rollback_db=False, error=f"Error Processing Row: {i + _ + 1}: {e}")
        
        if inventory_items:
            try:
                db.session.add_all(inventory_items)
                db.session.commit()
                imported_count += len(inventory_items)
                log_memory_usage(f"After importing {imported_count} items")
                snapshot = tracemalloc.take_snapshot()
                top_stats = snapshot.statistics('lineno')
                print("[TOP MEMORY USAGE]")
                for stat in top_stats[:3]:
                    print(stat)

                # Explicit cleanup to prevent memory leaks
                db.session.expunge_all()
                gc.collect()
            except Exception as e:
                return HDCoError.server_error(rollback_db=True, error=e)
    
    return APIResponse.respond({"message": "Inventory updated successfully!"}, 200)