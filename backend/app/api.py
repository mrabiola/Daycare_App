from flask_restx import Api, Resource, fields

# Initialize API
api = Api(
    version='1.0',
    title='Daycare Management API',
    description='API for managing a daycare center',
    doc='/api/docs'
)

# Namespaces
ns_auth = api.namespace('auth', description='Authentication operations')
ns_children = api.namespace('children', description='Child management operations')
ns_attendance = api.namespace('attendance', description='Attendance operations')
ns_payments = api.namespace('payments', description='Payment operations')
ns_activities = api.namespace('activities', description='Activity operations')

# Models
child_model = api.model('Child', {
    'id': fields.Integer(readonly=True, description='Child identifier'),
    'first_name': fields.String(required=True, description='Child first name'),
    'last_name': fields.String(required=True, description='Child last name'),
    'date_of_birth': fields.Date(required=True, description='Child date of birth'),
    'parent_id': fields.Integer(required=True, description='Parent identifier')
})

child_input_model = api.model('ChildInput', {
    'first_name': fields.String(required=True, description='Child first name'),
    'last_name': fields.String(required=True, description='Child last name'),
    'date_of_birth': fields.Date(required=True, description='Child date of birth')
})

attendance_model = api.model('Attendance', {
    'id': fields.Integer(readonly=True, description='Attendance identifier'),
    'child_id': fields.Integer(required=True, description='Child identifier'),
    'date': fields.Date(required=True, description='Attendance date'),
    'check_in': fields.DateTime(description='Check-in time'),
    'check_out': fields.DateTime(description='Check-out time'),
    'status': fields.String(description='Attendance status')
})

payment_model = api.model('Payment', {
    'id': fields.Integer(readonly=True, description='Payment identifier'),
    'child_id': fields.Integer(required=True, description='Child identifier'),
    'amount': fields.Float(required=True, description='Payment amount'),
    'date': fields.Date(required=True, description='Payment date'),
    'status': fields.String(description='Payment status')
})

activity_model = api.model('Activity', {
    'id': fields.Integer(readonly=True, description='Activity identifier'),
    'name': fields.String(required=True, description='Activity name'),
    'description': fields.String(description='Activity description'),
    'start_time': fields.DateTime(required=True, description='Activity start time'),
    'end_time': fields.DateTime(required=True, description='Activity end time')
})

# Example route with documentation
@ns_children.route('')
class ChildList(Resource):
    @ns_children.doc('list_children')
    @ns_children.marshal_list_with(child_model)
    def get(self):
        """List all children"""
        from app.models import Child
        return Child.query.all()

    @ns_children.doc('create_child')
    @ns_children.expect(child_input_model)
    @ns_children.marshal_with(child_model, code=201)
    def post(self):
        """Create a new child"""
        from app.models import Child
        from app import db
        data = api.payload
        child = Child(**data)
        db.session.add(child)
        db.session.commit()
        return child, 201

# Add more routes with documentation here... 