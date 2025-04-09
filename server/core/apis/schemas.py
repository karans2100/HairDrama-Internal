from core import ma
from core.models.hsn import hsnCode


class hsnCodeSchema(ma.SQLAlchemySchema):
    class Meta:
        model = hsnCode
        load_instance = True

    id = ma.auto_field()
    code = ma.auto_field()
    tax = ma.auto_field()


hsn_code_schema = hsnCodeSchema()
hsn_codes_schema = hsnCodeSchema(many=True)
