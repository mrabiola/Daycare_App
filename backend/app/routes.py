from flask import Blueprint, jsonify, request, current_app
from app import db
from app.models import Student, Parent, DailyRecord
from app.utils.schemas import checkin_schema, checkout_schema
from app.utils.error_handlers import NotFoundError, ValidationError as APIValidationError, ConflictError
from datetime import datetime
from sqlalchemy import or_, desc
from marshmallow import ValidationError

main = Blueprint('main', __name__)


def validate_request(schema):
    """Validate request JSON against a schema."""
    if not request.is_json:
        raise APIValidationError("Content-Type must be application/json")
    try:
        return schema.load(request.get_json() or {})
    except ValidationError as err:
        raise APIValidationError("Validation failed", errors=err.messages)


@main.route('/api/students', methods=['GET'])
def get_students():
    """Get all active students."""
    students = Student.query.filter_by(active=True).all()
    result = []
    
    for student in students:
        student_data = {
            'id': student.id,
            'first_name': student.first_name,
            'last_name': student.last_name,
            'full_name': student.full_name,
            'is_checked_in': student.is_checked_in()
        }
        result.append(student_data)
    
    return jsonify(result)


@main.route('/api/search', methods=['GET'])
def search_by_phone_or_name():
    """Search students by phone number or name."""
    search_term = request.args.get('term', '').strip()
    
    if not search_term:
        return jsonify([])
    
    # Search by phone number in parents
    parents = Parent.query.filter(Parent.phone_number.like(f'%{search_term}%')).all()
    student_ids = set()
    
    for parent in parents:
        for student in parent.students:
            if student.active:
                student_ids.add(student.id)
    
    # Also search by student name
    name_students = Student.query.filter(
        Student.active == True,
        or_(
            Student.first_name.ilike(f'%{search_term}%'),
            Student.last_name.ilike(f'%{search_term}%')
        )
    ).all()
    
    for student in name_students:
        student_ids.add(student.id)
    
    # Get all found students
    students = Student.query.filter(Student.id.in_(student_ids)).all()
    
    result = []
    for student in students:
        parents_list = [{
            'id': parent.id,
            'name': parent.full_name,
            'phone': parent.phone_number,
            'is_authorized': parent.is_authorized_pickup
        } for parent in student.parents]
        
        student_data = {
            'id': student.id,
            'first_name': student.first_name,
            'last_name': student.last_name,
            'full_name': student.full_name,
            'is_checked_in': student.is_checked_in(),
            'parents': parents_list
        }
        result.append(student_data)
    
    return jsonify(result)


@main.route('/api/check-in', methods=['POST'])
def checkin():
    """Check in a student."""
    data = validate_request(checkin_schema)
    
    student_id = data.get('student_id')
    checked_by = data.get('checked_by', '')
    notes = data.get('notes', '')
    
    student = Student.query.get(student_id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    # Make sure student is active
    if not student.active:
        return jsonify({
            'success': False,
            'message': 'Student is not active'
        }), 400
    
    today = datetime.utcnow().date()
    
    # Check if there's already a record for today
    daily_record = DailyRecord.query.filter_by(student_id=student_id, date=today).first()
    
    if daily_record and daily_record.check_in_time:
        return jsonify({
            'success': False,
            'message': 'Student is already checked in today'
        }), 400
    
    # Create new daily record if it doesn't exist
    if not daily_record:
        daily_record = DailyRecord(
            student_id=student_id,
            date=today
        )
        db.session.add(daily_record)
    
    # Update check-in information
    daily_record.check_in_time = datetime.utcnow()
    daily_record.check_in_by = checked_by
    daily_record.check_in_notes = notes
    
    db.session.commit()
    
    current_app.logger.info(f"Student {student.full_name} (ID: {student_id}) checked in by {checked_by or 'unknown'}")
    
    return jsonify({
        'success': True,
        'message': 'Check-in successful', 
        'timestamp': daily_record.check_in_time.isoformat(),
        'record_id': daily_record.id,
        'student_name': student.full_name
    })


@main.route('/api/check-out', methods=['POST'])
def checkout():
    """Check out a student."""
    data = validate_request(checkout_schema)
    
    student_id = data.get('student_id')
    checked_by = data.get('checked_by', '')
    parent_id = data.get('parent_id')
    parent_phone = data.get('parent_phone', '')
    parent_pin = data.get('parent_pin', '')
    notes = data.get('notes', '')
    
    student = Student.query.get(student_id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    today = datetime.utcnow().date()
    
    # Find today's record
    daily_record = DailyRecord.query.filter_by(student_id=student_id, date=today).first()
    
    if not daily_record or not daily_record.check_in_time:
        return jsonify({
            'success': False,
            'message': 'Student is not checked in today'
        }), 400
    
    if daily_record.check_out_time:
        return jsonify({
            'success': False,
            'message': 'Student is already checked out today'
        }), 400
    
    # Verify parent authorization if parent_id or parent_phone is provided
    parent = None
    
    if parent_id:
        parent = Parent.query.get(parent_id)
    elif parent_phone:
        parent = Parent.query.filter_by(phone_number=parent_phone).first()
    
    if parent:
        # Verify parent is authorized for pickup
        if not parent.is_authorized_pickup:
            return jsonify({
                'success': False,
                'message': 'This person is not authorized for pickup'
            }), 403
        
        # Verify PIN when the parent has one configured
        if parent.pin:
            if not parent_pin:
                return jsonify({
                    'success': False,
                    'message': 'PIN is required for this parent/guardian'
                }), 400

            if parent.pin != parent_pin:
                return jsonify({
                    'success': False,
                    'message': 'Invalid PIN code'
                }), 401
        
        # Make sure parent is associated with this student
        if student not in parent.students:
            return jsonify({
                'success': False,
                'message': 'This person is not associated with this student'
            }), 403
            
        # Set parent in record
        daily_record.parent_id = parent.id
    
    # Update check-out information
    daily_record.check_out_time = datetime.utcnow()
    daily_record.check_out_by = checked_by
    daily_record.check_out_notes = notes
    
    db.session.commit()
    
    # Calculate duration
    duration = None
    if daily_record.check_in_time and daily_record.check_out_time:
        duration = (daily_record.check_out_time - daily_record.check_in_time).total_seconds() / 60
    
    current_app.logger.info(f"Student {student.full_name} (ID: {student_id}) checked out by {checked_by or 'unknown'}")
    
    return jsonify({
        'success': True,
        'message': 'Check-out successful', 
        'timestamp': daily_record.check_out_time.isoformat(),
        'duration_minutes': duration,
        'student_name': student.full_name
    })


@main.route('/api/daily-status', methods=['GET'])
def get_daily_status():
    """Get check-in status for all students for today."""
    today = datetime.utcnow().date()
    
    # Get all active students
    students = Student.query.filter_by(active=True).all()
    
    result = []
    for student in students:
        # Find today's record
        record = DailyRecord.query.filter_by(student_id=student.id, date=today).first()
        
        status = {
            'id': student.id,
            'name': student.full_name,
            'checked_in': False,
            'checked_out': False,
            'check_in_time': None,
            'check_out_time': None
        }
        
        if record:
            if record.check_in_time:
                status['checked_in'] = True
                status['check_in_time'] = record.check_in_time.isoformat()
                status['check_in_by'] = record.check_in_by
            
            if record.check_out_time:
                status['checked_out'] = True
                status['check_out_time'] = record.check_out_time.isoformat()
                status['check_out_by'] = record.check_out_by
        
        result.append(status)
    
    return jsonify(result)


# Add verification endpoint for admin login
@main.route('/api/admin/verify', methods=['GET'])
def verify_admin():
    """Verify admin credentials - used by frontend for Basic Auth check."""
    from app.models import Staff
    
    auth = request.authorization
    if not auth:
        return jsonify({"valid": False, "message": "Authentication required"}), 401
    
    staff = Staff.query.filter_by(username=auth.username).first()
    if not staff or not staff.check_password(auth.password):
        return jsonify({"valid": False, "message": "Invalid credentials"}), 401
    
    if not staff.is_admin:
        return jsonify({"valid": False, "message": "Admin access required"}), 403
        
    return jsonify({
        "valid": True,
        "staff_id": staff.id,
        "name": staff.full_name,
        "is_admin": staff.is_admin
    })