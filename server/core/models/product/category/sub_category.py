from core import db
from .category import productCategory
from core.models.user.user import User
from core.libs import helpers


class productSubCategory(db.Model):
    __tablename__ = "productSubCategory"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    category_id = db.Column(
        db.Integer, db.ForeignKey(productCategory.id), nullable=False
    )
    code = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text, nullable=False)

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
    def filter(cls, *criterion):
        """Retrieves the subCategory by the given query criterion"""
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)

    @classmethod
    def get_all(cls, category_id):
        return cls.query.all()

    @classmethod
    def get_by_id(cls, _id):
        """Retrieves the subCategory by its id."""
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_by_code(cls, code):
        return cls.query.filter(cls.code == code).first()

    @classmethod
    def get_by_category(cls, category_id):
        return cls.query.filter(cls.category_id == category_id).all()
