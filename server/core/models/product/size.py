from core import db


class Size(db.Model):
    """
    this table holds the sized of products i.e. (small(S), medium(M), large(L), etc)
    """

    __tablename__ = "productSize"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    name = db.Column(db.Text, nullable=False, unique=True)

    @classmethod
    def filter(cls, *criterion):
        """Retrieves the productSize by the given query criterion"""
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)

    @classmethod
    def get_by_id(cls, _id):
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_my_name(cls, name):
        return cls.query.filter(cls.name == name).first()

    @classmethod
    def get_all(cls):
        return cls.query.all()
