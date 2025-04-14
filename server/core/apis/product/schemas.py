from core import ma
from core.models.product.product import Product
from core.models.product.size import Size
from core.models.product.brand import Brand
from core.models.product.hsn import hsnCode


class ProductSchema(ma.SQLAlchemySchema):
    class Meta:
        model = Product
        load_instance = True

    id = ma.auto_field()
    sku = ma.auto_field()
    name = ma.auto_field()
    brand = ma.auto_field()
    category = ma.auto_field()
    sub_category = ma.auto_field()
    barcode = ma.auto_field()
    image_url = ma.auto_field()

    color = ma.auto_field()
    size = ma.auto_field()
    hsn = ma.auto_field()
    mrp = ma.auto_field()

    unit_of_measure = ma.auto_field()
    material = ma.auto_field()
    weight = ma.auto_field()
    height_dimension = ma.auto_field()
    width_dimension = ma.auto_field()
    length_dimesnion = ma.auto_field()

    created_by = ma.auto_field()
    updated_by = ma.auto_field()


# import these for creating db dumps
product_schema = ProductSchema()
products_schema = ProductSchema(many=True)


class ProductSizeSchema(ma.SQLAlchemyAutoSchema):
    class Meta:
        model = Size
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field()


product_size_schema = ProductSizeSchema()
product_sizes_schema = ProductSizeSchema(many=True)


class ProductBrandSchema(ma.SQLAlchemyAutoSchema):
    class Meta:
        model = Brand
        load_instance = True

    id = ma.auto_field()
    name = ma.auto_field()


product_brand_schema = ProductBrandSchema()
product_brands_schema = ProductBrandSchema(many=True)


class hsnCodeSchema(ma.SQLAlchemySchema):
    class Meta:
        model = hsnCode
        load_instance = True

    id = ma.auto_field()
    code = ma.auto_field()
    tax = ma.auto_field()


hsn_code_schema = hsnCodeSchema()
hsn_codes_schema = hsnCodeSchema(many=True)
