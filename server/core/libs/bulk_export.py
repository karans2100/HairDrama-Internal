import pandas as pd
from flask import Response
import io

from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError
from core.models.product.product import Product
from core.models.product.tag import Tag
from core.models.product.fabric import Fabric
from core.models.product.brand import Brand
from core.models.product.classification import Classification
from core.models.product.category.category import productCategory
from core.models.product.category.sub_category import productSubCategory
from core.models.product.size import Size
from core.models.product.hsn import hsnCode

from core.apis.product.schemas import products_schema, tags_schema, product_fabrics_schema, product_brands_schema, product_classifications_schema, product_sizes_schema, hsn_codes_schema
from core.apis.product.category.schemas import product_categories_schema, product_sub_categories_schema

def bulk_export_products():
    try:
        products = products_schema.dump(Product.get_all())

        if len(products) == 0:
            return APIResponse.respond({"message": "No Products in the Database"}, 204)
        
        # Create lookup dictionaries more efficiently
        lookups = {
            'tags': {item["id"]: item["name"] for item in tags_schema.dump(Tag.get_all())},
            'fabrics': {item["id"]: item["name"] for item in product_fabrics_schema.dump(Fabric.get_all())},
            'brands': {item["id"]: item["name"] for item in product_brands_schema.dump(Brand.get_all())},
            'classifications': {item["id"]: item["name"] for item in product_classifications_schema.dump(Classification.get_all())},
            'categories': {item["id"]: item["code"] for item in product_categories_schema.dump(productCategory.get_all())},
            'sub_categories': {item["id"]: item["code"] for item in product_sub_categories_schema.dump(productSubCategory.get_all())},
            'sizes': {item["id"]: item["name"] for item in product_sizes_schema.dump(Size.get_all())},
            'hsn_codes': {item["id"]: item["code"] for item in hsn_codes_schema.dump(hsnCode.get_all())}
        }

        # Process products more efficiently
        processed_products = []
        for product in products:
            # Use list comprehension for arrays
            product["tags"] = ",".join([lookups['tags'][tag_id] for tag_id in product["tags"]])
            product["fabrics"] = ",".join([lookups['fabrics'][fabric_id] for fabric_id in product["fabrics"]])
            
            # Replace foreign keys
            product["brand"] = lookups['brands'].get(product["brand"], "")
            product["classification"] = lookups['classifications'].get(product["classification"], "")
            product["category"] = lookups['categories'].get(product["category"], "")
            product["sub_category"] = lookups['sub_categories'].get(product["sub_category"], "")
            product["size"] = lookups['sizes'].get(product["size"], "")
            product["hsn"] = lookups['hsn_codes'].get(product["hsn"], "")
            
            # Remove unwanted fields
            for field in ["created_by", "updated_by", "id"]:
                product.pop(field, None)
            
            processed_products.append(product)
        
        # Converting it to dataframe
        df = pd.DataFrame(processed_products)

        # Convert to CSV in memory
        output = io.StringIO()
        df.to_csv(output, index=False)
        csv_data = output.getvalue()

        # Give file in response
        return Response(
            csv_data,
            mimetype='text/csv',
            headers={
                "Content-Disposition": "attachment; filename=Product-Master-Data.csv"
            }
        )
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)