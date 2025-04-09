from core import db


class hsnCode(db.Model):
    __tablename__ = "hsnCode"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    code = db.Column(db.Text, nullable=False, unique=True)
    tax = db.Column(db.Float, nullable=False)

    @classmethod
    def filter(cls, *criterion):
        """Retrieves the HNS by the given query criterion"""
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)

    @classmethod
    def get_by_id(cls, _id):
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_by_code(cls, code):
        return cls.query.filter(cls.code == code).first()

    @classmethod
    def get_all(cls):
        return cls.query.all()
