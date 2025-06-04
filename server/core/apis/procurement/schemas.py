from core import ma
from core.models.procurement.mr import MR

class MRSchema(ma.SQLAlchemyAutoSchema):
    class Meta:
        model = MR
        load_instance = True
    
    id = ma.auto_field()
    owner = ma.auto_field()
    date = ma.auto_field()
    details = ma.auto_field()
    vendor_code = ma.auto_field()
    purchase_state = ma.auto_field()
    total_amount = ma.auto_field()
    type = ma.auto_field()
    department = ma.auto_field()
    reason = ma.auto_field()
    location = ma.auto_field()
    payment_terms = ma.auto_field()

    po_number = ma.auto_field()
    po_created_date = ma.auto_field()
    po_created_by = ma.auto_field()

    po_review_date = ma.auto_field()
    po_review_by = ma.auto_field()

    po_approved_date = ma.auto_field()
    po_approved_by = ma.auto_field()
    remarks = ma.auto_field()

    purchase_booking_ref_number = ma.auto_field()
    purchase_booking_ref_date = ma.auto_field()
    snooze_date = ma.auto_field()

# import these for creating dump dbs
mr_schema = MRSchema()
mrs_schema = MRSchema(many=True)
