from core.apis.user.user import user_resources
from core.apis.user.role import user_role_resources
from core.apis.product.hsn import hsn_resources
from core.apis.product.product import product_resources
from core.apis.product.size import product_size_resources
from core.apis.product.brand import product_brand_resources
from core.apis.product.category.category import product_category_resources
from core.apis.product.category.sub_category import product_sub_category_resources
from core.apis.product.image import product_image_resources
from core.apis.product.fabric import product_fabric_resources
from core.apis.product.classification import product_classification_resources
from core.apis.product.tag import product_tag_resources
from core.apis.product.barcode import product_barcode_resources
from core.apis.procurement.mr import mr_resources
from core.apis.procurement.vendor import vendor_resources
from core.apis.procurement.sku import sku_resources

ALL_API_ROUTES = [
    (user_resources, "/user"),
    (user_role_resources, "/user/role"),
    (hsn_resources, "/hsn"),
    (product_resources, "/product"),
    (product_size_resources, "/product/size"),
    (product_brand_resources, "/product/brand"),
    (product_category_resources, "/product/category"),
    (product_sub_category_resources, "/product/category_sub"),
    (product_image_resources, "/product/image"),
    (product_fabric_resources, "/product/fabric"),
    (product_tag_resources, "/product/tag"),
    (product_classification_resources, "/product/classification"),
    (product_barcode_resources, "/product/barcode"),
    (mr_resources, "/procurement/mr"),
    (vendor_resources, "/procurement/vendor"),
    (sku_resources, "/procurement/sku"),
]
