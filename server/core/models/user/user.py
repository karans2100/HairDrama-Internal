from core import db
from .role import Role
from core.libs import helpers


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True, autoincrement=True, nullable=False)
    email = db.Column(db.Text, nullable=False, unique=True)
    password = db.Column(db.Text, nullable=False)
    role = db.Column(db.Integer, db.ForeignKey(Role.id), nullable=False)  # use fk
    created_at = db.Column(
        db.TIMESTAMP(timezone=True),
        default=helpers.get_utc_now(),
        nullable=False,
        onupdate=helpers.get_utc_now(),
    )

    @classmethod
    def filter(cls, *criterion):
        db_query = db.session.query(cls)
        return db_query.filter(*criterion)

    @classmethod
    def get_by_id(cls, _id: int):
        return cls.query.filter(cls.id == _id).first()

    @classmethod
    def get_by_email(cls, email: str):
        return cls.query.filter(cls.email == email).first()

    @classmethod
    def get_by_role(cls, role: int):  # use role id as role is fk
        return cls.query.filter(cls.role == role).all()

    @classmethod
    def get_all(cls):
        return cls.query.all()
