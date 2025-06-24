from core import db
from core.libs import helpers
from core.models.user.user import User

class Sku(db.Model):
    __tablename__="sku"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    code = db.Column(db.String(500), nullable=False, unique=True)
    uom = db.Column(db.String(20), nullable=False)

    created_by = db.Column(db.Integer, db.ForeignKey(User.id), nullable=False)
    created_at = db.Column(
        db.DateTime(), 
        default=helpers.get_ist_now,
        nullable=False)
    updated_by = db.Column(db.Integer, db.ForeignKey(User.id), nullable=False)
    updated_at = db.Column(
        db.DateTime(),
        default=helpers.get_ist_now,
        onupdate=helpers.get_ist_now,
        nullable=False)

    @classmethod
    def get_by_id(cls, id):
        """Retrieves the Sku from its id."""
        return cls.query.filter(cls.id == id).first()
    
    @classmethod
    def get_by_code(cls, code):
        """Retrieves the Sku from its code."""
        return cls.query.filter(cls.code == code).first()
    
    @classmethod
    def get_all(cls):
        return cls.query.all()