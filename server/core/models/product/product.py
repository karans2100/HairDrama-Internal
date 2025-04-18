from core import db
from core.libs import helpers
from core.models.user.user import User
from .brand import Brand
from .size import Size
from core.models.product.hsn import hsnCode
from .category.sub_category import productSubCategory
from .category.category import productCategory
from .classification import Classification
from .fabric import Fabric
from .tag import Tag
from sqlalchemy.ext.associationproxy import association_proxy

# TODO add tags(m2m) fabric(m2m)


class ProductFabric(db.Model):
    __tablename__ = "product_fabrics"
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"))
    fabric_id = db.Column(db.Integer, db.ForeignKey("fabrics.id"))
    added_on = db.Column(db.DateTime, default=helpers.get_utc_now)

    product = db.relationship("Product", back_populates="fabric_links")
    fabric = db.relationship("Fabric", back_populates="product_links")

    @classmethod
    def get_by_product(cls, product_id):
        """Retrieves the fabrics by its id."""
        return cls.query.filter(cls.product_id == product_id).all()


class ProductTag(db.Model):
    __tablename__ = "product_tags"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"))
    tag_id = db.Column(db.Integer, db.ForeignKey("tags.id"))
    added_on = db.Column(db.DateTime, default=helpers.get_utc_now)

    product = db.relationship("Product", back_populates="tag_links")
    tag = db.relationship("Tag", back_populates="product_links")


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    sku = db.Column(db.Text, unique=True, nullable=False)
    name = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text, nullable=True)
    remark = db.Column(db.Text, nullable=True)
    brand = db.Column(db.Integer, db.ForeignKey(Brand.id), nullable=False)
    classification = db.Column(
        db.Integer, db.ForeignKey(Classification.id), nullable=False
    )
    category = db.Column(db.Integer, db.ForeignKey(productCategory.id), nullable=False)
    sub_category = db.Column(
        db.Integer, db.ForeignKey(productSubCategory.id), nullable=False
    )
    barcode = db.Column(
        db.Text(13),
        unique=True,
        nullable=False,
    )
    # Many2many

    fabric_links = db.relationship(
        "ProductFabric", back_populates="product", cascade="all, delete-orphan"
    )
    fabrics = association_proxy("fabric_links", "fabric")

    tag_links = db.relationship(
        "ProductTag", back_populates="product", cascade="all, delete-orphan"
    )
    tags = association_proxy("tag_links", "tag")

    image_url = db.Column(
        db.Text
    )  # comma seprated endpoints to all the image locations
    color = db.Column(db.Text, nullable=False)
    size = db.Column(db.Integer, db.ForeignKey(Size.id), nullable=False)
    hsn = db.Column(db.Integer, db.ForeignKey(hsnCode.id), nullable=False)
    calculated_mrp = db.Column(db.Float, nullable=False)
    landing_price = db.Column(db.Float, nullable=False)
    cogs = db.Column(db.Float, nullable=False)
    cost_price = db.Column(db.Float, nullable=False)
    base_cost = db.Column(db.Float, nullable=False)
    unit_of_measure = db.Column(db.Text)
    material = db.Column(db.Text)
    weight = db.Column(db.Float)
    height_dimension = db.Column(db.Float)
    width_dimension = db.Column(db.Float)
    length_dimesnion = db.Column(db.Float)

    # for backend only
    created_at = db.Column(
        db.TIMESTAMP(timezone=True),
        default=helpers.get_utc_now,
        nullable=False,
        onupdate=helpers.get_utc_now,
    )
    created_by = db.Column(db.Integer, db.ForeignKey(User.id), nullable=False)
    updated_by = db.Column(db.Integer, db.ForeignKey(User.id), nullable=False)

    @classmethod
    def get_by_id(cls, _id):
        """Retrieves the product by its id."""
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_by_sku(cls, sku):
        """Retrives the products based on sku."""
        return cls.query.filter(cls.sku == sku).first()

    @classmethod
    def get_by_barcode(cls, barcode):
        """Retrives the products based on barcode."""
        return cls.query.filter(cls.barcode == barcode).first()

    @classmethod
    def get_all(cls):
        """Retrives all the products."""
        return cls.query.all()

    @classmethod
    def filter(cls, *criterion):
        """Retrieves the product by the given query criterion."""
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)
