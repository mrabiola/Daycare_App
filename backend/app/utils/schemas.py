"""
Marshmallow schemas for input validation
"""
from marshmallow import Schema, fields, validate, validates, ValidationError, pre_load
from datetime import datetime, date
import re


class BaseSchema(Schema):
    """Base schema with common configuration"""
    class Meta:
        strict = True


# ============ Student Schemas ============

class StudentCreateSchema(BaseSchema):
    first_name = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    last_name = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    date_of_birth = fields.Date(required=False, allow_none=True)
    notes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=1000))
    active = fields.Bool(required=False, load_default=True)
    parent_ids = fields.List(fields.Int(), required=False, load_default=[])


class StudentUpdateSchema(BaseSchema):
    first_name = fields.Str(required=False, validate=validate.Length(min=1, max=50))
    last_name = fields.Str(required=False, validate=validate.Length(min=1, max=50))
    date_of_birth = fields.Date(required=False, allow_none=True)
    notes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=1000))
    active = fields.Bool(required=False)
    parent_ids = fields.List(fields.Int(), required=False)


# ============ Parent Schemas ============

class ParentCreateSchema(BaseSchema):
    first_name = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    last_name = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    phone_number = fields.Str(required=True, validate=validate.Length(min=7, max=20))
    email = fields.Email(required=False, allow_none=True)
    pin = fields.Str(required=False, allow_none=True, validate=validate.Regexp(r'^\d{4}$', error='PIN must be exactly 4 digits'))
    is_authorized_pickup = fields.Bool(required=False, load_default=True)
    relationship = fields.Str(required=False, allow_none=True, validate=validate.Length(max=50))
    emergency_contact = fields.Bool(required=False, load_default=False)
    student_ids = fields.List(fields.Int(), required=False, load_default=[])

    @validates('phone_number')
    def validate_phone(self, value):
        # Remove common formatting characters
        cleaned = re.sub(r'[\s\-\(\)\.]', '', value)
        if not re.match(r'^\+?\d{7,15}$', cleaned):
            raise ValidationError('Invalid phone number format')


class ParentUpdateSchema(BaseSchema):
    first_name = fields.Str(required=False, validate=validate.Length(min=1, max=50))
    last_name = fields.Str(required=False, validate=validate.Length(min=1, max=50))
    phone_number = fields.Str(required=False, validate=validate.Length(min=7, max=20))
    email = fields.Email(required=False, allow_none=True)
    pin = fields.Str(required=False, allow_none=True, validate=validate.Regexp(r'^\d{4}$', error='PIN must be exactly 4 digits'))
    is_authorized_pickup = fields.Bool(required=False)
    relationship = fields.Str(required=False, allow_none=True, validate=validate.Length(max=50))
    emergency_contact = fields.Bool(required=False)
    student_ids = fields.List(fields.Int(), required=False)


# ============ Check-in/Check-out Schemas ============

class CheckInSchema(BaseSchema):
    student_id = fields.Int(required=True)
    checked_by = fields.Str(required=False, load_default='', validate=validate.Length(max=100))
    notes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))


class CheckOutSchema(BaseSchema):
    student_id = fields.Int(required=True)
    checked_by = fields.Str(required=False, load_default='', validate=validate.Length(max=100))
    parent_id = fields.Int(required=False, allow_none=True)
    parent_phone = fields.Str(required=False, allow_none=True)
    parent_pin = fields.Str(required=False, allow_none=True)
    notes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))


# ============ Staff Schemas ============

class StaffCreateSchema(BaseSchema):
    username = fields.Str(required=True, validate=validate.Length(min=3, max=50))
    password = fields.Str(required=True, validate=validate.Length(min=6, max=128))
    first_name = fields.Str(required=False, load_default='', validate=validate.Length(max=50))
    last_name = fields.Str(required=False, load_default='', validate=validate.Length(max=50))
    email = fields.Email(required=False, allow_none=True)
    is_admin = fields.Bool(required=False, load_default=False)
    active = fields.Bool(required=False, load_default=True)

    @validates('username')
    def validate_username(self, value):
        if not re.match(r'^[a-zA-Z0-9_]+$', value):
            raise ValidationError('Username can only contain letters, numbers, and underscores')


class StaffLoginSchema(BaseSchema):
    username = fields.Str(required=True)
    password = fields.Str(required=True)


# ============ Report Schemas ============

class DateRangeSchema(BaseSchema):
    start_date = fields.Date(required=False)
    end_date = fields.Date(required=False)
    
    @pre_load
    def parse_dates(self, data, **kwargs):
        # Convert string dates to date objects if needed
        for field in ['start_date', 'end_date']:
            if field in data and isinstance(data[field], str):
                try:
                    data[field] = datetime.strptime(data[field], '%Y-%m-%d').date()
                except ValueError:
                    pass
        return data


# Schema instances for easy import
student_create_schema = StudentCreateSchema()
student_update_schema = StudentUpdateSchema()
parent_create_schema = ParentCreateSchema()
parent_update_schema = ParentUpdateSchema()
checkin_schema = CheckInSchema()
checkout_schema = CheckOutSchema()
staff_create_schema = StaffCreateSchema()
staff_login_schema = StaffLoginSchema()
date_range_schema = DateRangeSchema()
