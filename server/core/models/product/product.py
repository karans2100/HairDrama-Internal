from core import db
from core.libs import helpers
from core.models.user.user import User
from .brand import Brand
from .size import Size
from core.models.product.hsn import hsnCode
from .category.sub_category import productSubCategory
from .category.category import productCategory


# TODO add new fields based on email by jay
# TODO add collection(m2m), ocassion(m2m)


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    sku = db.Column(db.Text, unique=True, nullable=False)
    name = db.Column(db.Text, nullable=False)
    brand = db.Column(db.Integer, db.ForeignKey(Brand.id), nullable=False)
    category = db.Column(db.Integer, db.ForeignKey(productCategory.id), nullable=False)
    sub_category = db.Column(
        db.Integer, db.ForeignKey(productSubCategory.id), nullable=False
    )
    barcode = db.Column(
        db.Text(13),
        unique=True,
        nullable=False,
    )
    image_url = db.Column(
        db.Text,
        # comma seprated
        unique=False,
        # nullable=False,
    )  # make user upload an image pass the local dir for that image to this field
    color = db.Column(db.Text, nullable=False)
    size = db.Column(db.Integer, db.ForeignKey(Size.id), nullable=False)
    hsn = db.Column(db.Integer, db.ForeignKey(hsnCode.id), nullable=False)
    mrp = db.Column(db.Float, nullable=False)  # check with jay , tulsi, arti

    # nullable columns TODO check with ppl
    unit_of_measure = db.Column(db.Text)
    material = db.Column(db.Text)  # parameters TBD
    weight = db.Column(db.Float)  # in grams
    height_dimension = db.Column(db.Float)  # in cm
    width_dimension = db.Column(db.Float)  # in cm
    length_dimesnion = db.Column(db.Float)  # in cm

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
