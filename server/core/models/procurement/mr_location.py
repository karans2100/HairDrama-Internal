from core import db

class MRLocation(db.Model):
    __tablename__="mr_locations"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    name = db.Column(db.String(100), nullable=False, unique=True)

    @classmethod
    def get_by_id(cls, id):
        """Retrieves the MR Location from its id."""
        return cls.query.filter(cls.id == id).first()
    
    @classmethod
    def get_by_name(cls, name):
        """Retrieves the MR Location from its name."""
        return cls.query.filter(cls.name == name).first()
    
    @classmethod
    def get_all(cls):
        return cls.query.all()