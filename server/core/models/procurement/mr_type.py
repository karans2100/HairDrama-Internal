from core import db

class MRType(db.Model):
    __tablename__="mr_types"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    name = db.Column(db.String(200), nullable=False, unique=True)

    @classmethod
    def get_by_id(cls, id):
        """Retrieves the MRType from its id."""
        return cls.query.filter(cls.id == id).first()
    
    @classmethod
    def get_by_name(cls, name):
        """Retrieves the MRType from its name."""
        return cls.query.filter(cls.name == name).first()
    
    @classmethod
    def get_all(cls):
        return cls.query.all()