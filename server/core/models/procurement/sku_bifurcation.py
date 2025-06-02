from core import db
from server.core.models.procurement.mr import MR
from server.core.models.procurement.sku import Sku

class SKUBifurcation(db.Model):
    __tablename__="sku_bifurcation"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    mrid = db.Column(db.Integer, db.ForeignKey(MR.id), nullable=False)
    skuid = db.Column(db.Integer, db.ForeignKey(Sku.id), nullable=False)
    rate = db.Column(db.Float, nullable=False)
    qty = db.Column(db.Integer, nullable=False)
    tax = db.Column(db.Float, nullable=False)

    @classmethod
    def get_by_id(cls, id):
        """Retrieves the SKU Bifurcation from the id."""
        return cls.query.filter(cls.id == id).first()

    @classmethod
    def get_by_mrid(cls, mrid):
        """Retrieves all SKU Bifurcation from the MR id."""
        return cls.query.filter(cls.mrid == mrid).all()
    
    @classmethod
    def get_by_skuid(cls, skuid):
        """Retrieves all SKU Bifurcation from the SKU id."""
        return cls.query.filter(cls.skuid == skuid).all()
    
    @classmethod
    def get_by_mrid_skuid(cls, mrid, skuid):
        """Retrives the SKU Bifurcation from the MR id and SKU id."""
        return cls.query.filter(cls.mrid == mrid).filter(cls.skuid == skuid).first()
    
    @classmethod
    def get_all(cls):
        return cls.query.all()