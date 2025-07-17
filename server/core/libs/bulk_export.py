import csv
import io
from flask import Response
from sqlalchemy import text

from core.libs.response import APIResponse
from core.libs.exceptions import HDCoError

def bulk_export_products():
    """
    Optimized product export with better performance and error handling
    """
    try:
        # Option 1: Single SQL Query Approach (Most Efficient)
        return _export_with_single_query()
        
        # Option 2: Parallel Loading Approach (Fallback)
        # return _export_with_parallel_loading()
        
    except Exception as e:
        return HDCoError.server_error(rollback_db=False, error=e)

def _export_with_single_query():
    """
    Most efficient approach using a single SQL query with JOINs
    """
    # Single query to get all data with JOINs
    query = text("""
        SELECT 
            p.sku,
            p.fnsku,
            p.name,
            p.mrp,
            p.cop,
            p.description,
            p.remark,
            p.barcode,
            p.myntra_style_id,
            p.asin,
            p.nykaa_style_id,
            p.nykaa_fashion_style_id,
            p.image_url,
            p.color,
            p.calculated_mrp,
            p.landing_price,
            p.cogs,
            p.unit_of_measure,
            p.material,
            p.weight,
            p.height_dimension,
            p.width_dimension,
            p.length_dimension,
            p.vendor_lead_time,
            p.moq,
            p.status,
            p.type,
            p.priority,
            -- Get related data via JOINs
            b.name as brand,
            c.name as classification,
            cat.code as category,
            sub_cat.code as sub_category,
            s.name as size,
            h.code as hsn,
            -- Aggregate tags and fabrics
            STRING_AGG(DISTINCT t.name, ',') as tag_names,
            STRING_AGG(DISTINCT f.name, ',') as fabric_names
        FROM products p
        LEFT JOIN brands b ON p.brand = b.id
        LEFT JOIN classifications c ON p.classification = c.id
        LEFT JOIN product_category cat ON p.category = cat.id
        LEFT JOIN product_sub_category sub_cat ON p.sub_category = sub_cat.id
        LEFT JOIN product_size s ON p.size = s.id
        LEFT JOIN hsn_code h ON p.hsn = h.id
        LEFT JOIN product_tags pt ON p.id = pt.product_id
        LEFT JOIN tags t ON pt.tag_id = t.id
        LEFT JOIN product_fabrics pf ON p.id = pf.product_id
        LEFT JOIN fabrics f ON pf.fabric_id = f.id
        GROUP BY 
        p.id,
        p.sku,
        p.fnsku,
        p.name,
        p.mrp,
        p.cop,
        p.description,
        p.remark,
        p.barcode,
        p.myntra_style_id,
        p.asin,
        p.nykaa_style_id,
        p.nykaa_fashion_style_id,
        p.image_url,
        p.color,
        p.calculated_mrp,
        p.landing_price,
        p.cogs,
        p.unit_of_measure,
        p.material,
        p.weight,
        p.height_dimension,
        p.width_dimension,
        p.length_dimension,
        p.vendor_lead_time,
        p.moq,
        p.status,
        p.type,
        p.priority,
        b.name,
        c.name,
        cat.code,
        sub_cat.code,
        s.name,
        h.code
    ORDER BY p.id
    """)
    
    # Execute query and get results
    from core import db
    result = db.session.execute(query)
    
    # Stream CSV directly without pandas
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write headers
    headers = [
    'sku',
    'fnsku',
    'name',
    'mrp',
    'cop',
    'description',
    'remark',
    'brand',          
    'classification',  
    'category',        
    'sub_category', 
    'barcode',
    'myntra_style_id',
    'asin',
    'nykaa_style_id',
    'nykaa_fashion_style_id',
    'image_url',
    'tags',      
    'fabrics',
    'color',
    'size',            
    'hsn',   
    'calculated_mrp',
    'landing_price',
    'cogs',
    'unit_of_measure',
    'material',
    'weight',
    'height_dimension',
    'width_dimension',
    'length_dimension',
    'vendor_lead_time',
    'moq',
    'status',
    'type',
    'priority',                 
]
    writer.writerow(headers)
    
    # Write data rows
    row_count = 0
    for row in result:
        writer.writerow([
            row.sku or '',
            row.fnsku or '',
            row.name or '',
            row.mrp or '',
            row.cop or '',
            row.description or '',
            row.remark or '',
            row.brand or '',
            row.classification or '',
            row.category or '',
            row.sub_category or '',
            row.barcode or '',
            row.myntra_style_id or '',
            row.asin or '',
            row.nykaa_style_id or '',
            row.nykaa_fashion_style_id or '',
            row.image_url or '',
            row.tag_names or '',
            row.fabric_names or '',
            row.color or '',
            row.size or '',
            row.hsn or '',
            row.calculated_mrp or '',
            row.landing_price or '',
            row.cogs or '',
            row.unit_of_measure or '',
            row.material or '',
            row.weight or '',
            row.height_dimension or '',
            row.width_dimension or '',
            row.length_dimension or '',
            row.vendor_lead_time or '',
            row.moq or '',
            row.status or '',
            row.type or '',
            row.priority or ''
        ])
        row_count += 1
    
    if row_count == 0:
        return APIResponse.respond({"message": "No Products in the Database"}, 204)
    
    csv_data = output.getvalue()
    output.close()
    
    return Response(
        csv_data,
        mimetype='text/csv',
        headers={
            "Content-Disposition": "attachment; filename=Product-Master-Data.csv"
        }
    )

# def _export_with_parallel_loading():
#     """
#     Fallback approach using parallel loading of lookup data
#     """
#     # Load all lookup data in parallel
#     with ThreadPoolExecutor(max_workers=8) as executor:
#         futures = {
#             'products': executor.submit(_load_products),
#             'tags': executor.submit(_load_tags),
#             'fabrics': executor.submit(_load_fabrics),
#             'brands': executor.submit(_load_brands),
#             'classifications': executor.submit(_load_classifications),
#             'categories': executor.submit(_load_categories),
#             'sub_categories': executor.submit(_load_sub_categories),
#             'sizes': executor.submit(_load_sizes),
#             'hsn_codes': executor.submit(_load_hsn_codes)
#         }
        
#         # Get results
#         results = {key: future.result() for key, future in futures.items()}
    
#     products = results['products']
#     if not products:
#         return APIResponse.respond({"message": "No Products in the Database"}, 204)
    
#     # Create lookup dictionaries
#     lookups = {
#         'tags': {item["id"]: item["name"] for item in results['tags']},
#         'fabrics': {item["id"]: item["name"] for item in results['fabrics']},
#         'brands': {item["id"]: item["name"] for item in results['brands']},
#         'classifications': {item["id"]: item["name"] for item in results['classifications']},
#         'categories': {item["id"]: item["code"] for item in results['categories']},
#         'sub_categories': {item["id"]: item["code"] for item in results['sub_categories']},
#         'sizes': {item["id"]: item["name"] for item in results['sizes']},
#         'hsn_codes': {item["id"]: item["code"] for item in results['hsn_codes']}
#     }
    
#     # Stream CSV directly
#     output = io.StringIO()
#     writer = csv.writer(output)
    
#     # Write headers
#     headers = [
#     'sku',
#     'fnsku',
#     'name',
#     'mrp',
#     'cop',
#     'description',
#     'remark',
#     'brand',          
#     'classification',  
#     'category',        
#     'sub_category', 
#     'barcode',
#     'myntra_style_id',
#     'asin',
#     'nykaa_style_id',
#     'nykaa_fashion_style_id',
#     'image_url',
#     'tags',
#     'fabrics',
#     'color',
#     'size',            
#     'hsn',   
#     'calculated_mrp',
#     'landing_price',
#     'cogs',
#     'unit_of_measure',
#     'material',
#     'weight',
#     'height_dimension',
#     'width_dimension',
#     'length_dimension',
#     'vendor_lead_time',
#     'moq',
#     'status',
#     'type',
#     'priority'
# ]
#     writer.writerow(headers)
    
#     # Process and write products efficiently
#     for product in products:
#         # Handle tags and fabrics with error handling
#         tags = _safe_join([lookups['tags'].get(tag_id, f"Unknown-{tag_id}") 
#                           for tag_id in product.get("tags", [])])
#         fabrics = _safe_join([lookups['fabrics'].get(fabric_id, f"Unknown-{fabric_id}") 
#                              for fabric_id in product.get("fabrics", [])])
        
#         # Write row
#         writer.writerow([
#             product.get("name", ""),
#             product.get("description", ""),
#             product.get("price", ""),
#             lookups['brands'].get(product.get("brand"), ""),
#             lookups['classifications'].get(product.get("classification"), ""),
#             lookups['categories'].get(product.get("category"), ""),
#             lookups['sub_categories'].get(product.get("sub_category"), ""),
#             lookups['sizes'].get(product.get("size"), ""),
#             lookups['hsn_codes'].get(product.get("hsn"), ""),
#             tags,
#             fabrics,
#             product.get("created_at", ""),
#             product.get("updated_at", "")
#         ])
    
#     csv_data = output.getvalue()
#     output.close()
    
#     return Response(
#         csv_data,
#         mimetype='text/csv',
#         headers={
#             "Content-Disposition": "attachment; filename=Product-Master-Data.csv"
#         }
#     )

# Helper functions for parallel loading
# def _load_products():
#     return products_schema.dump(Product.get_all())

# def _load_tags():
#     return tags_schema.dump(Tag.get_all())

# def _load_fabrics():
#     return product_fabrics_schema.dump(Fabric.get_all())

# def _load_brands():
#     return product_brands_schema.dump(Brand.get_all())

# def _load_classifications():
#     return product_classifications_schema.dump(Classification.get_all())

# def _load_categories():
#     return product_categories_schema.dump(productCategory.get_all())

# def _load_sub_categories():
#     return product_sub_categories_schema.dump(productSubCategory.get_all())

# def _load_sizes():
#     return product_sizes_schema.dump(Size.get_all())

# def _load_hsn_codes():
#     return hsn_codes_schema.dump(hsnCode.get_all())

# def _safe_join(items):
#     """Safely join items, filtering out None values"""
#     return ",".join(str(item) for item in items if item is not None)