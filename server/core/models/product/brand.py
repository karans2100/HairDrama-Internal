from core import db


class Brand(db.Model):
    __tablename__ = "brands"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    name = db.Column(db.Text, nullable=False, unique=True)

    @classmethod
    def filter(cls, *criterion):
        """Retrieves the Brand by the given query criterion"""
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)

    @classmethod
    def get_by_id(cls, _id):
        """Retrieves the Brand by its id."""
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_my_name(cls, name):
        return cls.query.filter(cls.name == name).first()

    @classmethod
    def get_all(cls):
        return cls.query.all()
