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

        tags = tags_schema.dump(Tag.get_all())
        tags_dict = {item["id"]: item["name"] for item in tags}

        fabrics = product_fabrics_schema.dump(Fabric.get_all())
        fabrics_dict = {item["id"]: item["name"] for item in fabrics}

        brands = product_brands_schema.dump(Brand.get_all())
        brands_dict = {item["id"]: item["name"] for item in brands}

        classifications = product_classifications_schema.dump(Classification.get_all())
        classifications_dict = {item["id"]: item["name"] for item in classifications}

        categories = product_categories_schema.dump(productCategory.get_all())
        categories_dict = {item["id"]: item["code"] for item in categories}

        sub_categories = product_sub_categories_schema.dump(productSubCategory.get_all())
        sub_categories_dict = {item["id"]: item["code"] for item in sub_categories}

        sizes = product_sizes_schema.dump(Size.get_all())
        sizes_dict = {item["id"]: item["name"] for item in sizes}

        hsn_codes = hsn_codes_schema.dump(hsnCode.get_all())
        hsn_codes_dict = {item["id"]: item["code"] for item in hsn_codes}

        # Cleaning all products fields
        for i in range(0, len(products)):
            # Replace tags foreign key
            tags_arr = products[i]["tags"]
            for j in range(0, len(tags_arr)):
                tags_arr[j] = tags_dict[tags_arr[j]]
            products[i]["tags"] = ",".join(tags_arr)

            # Replace fabriccs foreign key
            fabrics_arr = products[i]["fabrics"]
            for j in range(0, len(fabrics_arr)):
                fabrics_arr[j] = fabrics_dict[fabrics_arr[j]]
            products[i]["fabrics"] = ",".join(fabrics_arr)

            # Replace brands foreign key
            if products[i]["brand"]:
                products[i]["brand"] = brands_dict[products[i]["brand"]]

            # Replace classifications foreign key
            if products[i]["classification"]:
                products[i]["classification"] = classifications_dict[products[i]["classification"]]

            # Replace categories foreign key
            if products[i]["category"]:
                products[i]["category"] = categories_dict[products[i]["category"]]

            # Replace sub categories foreign key
            if products[i]["sub_category"]:
                products[i]["sub_category"] = sub_categories_dict[products[i]["sub_category"]]

            # Replace sizes foreign key
            if products[i]["size"]:
                products[i]["size"] = sizes_dict[products[i]["size"]]

            # Replace hsn codes foreign key
            if products[i]["hsn"]:
                products[i]["hsn"] = hsn_codes_dict[products[i]["hsn"]]
            
            # Poping not required fields
            products[i].pop("created_by")
            products[i].pop("updated_by")
            products[i].pop("id")
        
        # Converting it to dataframe
        df = pd.DataFrame(products)

        # Convert to Excel in memory
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
            df.to_excel(writer, index=False, sheet_name='Products')
        output.seek(0)

        # Give file in response
        return Response(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            headers={
                "Content-Disposition": "attachment; filename=Product-Master-Dump.xlsx"
            }
        )
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)