from flask import Blueprint, jsonify, request, current_app, g
from app import db
from app.models import Student, Parent, DailyRecord, Staff
from app.utils.schemas import (
    student_create_schema, student_update_schema,
    parent_create_schema, parent_update_schema,
    staff_create_schema, staff_login_schema
)
from app.utils.error_handlers import (
    NotFoundError, ValidationError as APIValidationError,
    AuthenticationError, ConflictError
)
from datetime import datetime, date, timedelta
from werkzeug.security import generate_password_hash
from functools import wraps
from sqlalchemy import desc
from marshmallow import ValidationError

admin = Blueprint('admin', __name__)


def validate_request(schema):
    """Validate request JSON against a schema."""
    if not request.is_json:
        raise APIValidationError("Content-Type must be application/json")
    try:
        return schema.load(request.get_json() or {})
    except ValidationError as err:
        raise APIValidationError("Validation failed", errors=err.messages)


# Authentication decorator
def admin_required(f):
    """Decorator to require admin authentication."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth = request.authorization
        if not auth:
            return jsonify({
                "success": False,
                "message": "Authentication required"
            }), 401
        
        staff = Staff.query.filter_by(username=auth.username).first()
        if not staff or not staff.check_password(auth.password):
            current_app.logger.warning(f"Failed login attempt for username: {auth.username}")
            return jsonify({
                "success": False,
                "message": "Invalid credentials"
            }), 401
        
        if not staff.is_admin:
            current_app.logger.warning(f"Non-admin user {auth.username} attempted admin access")
            return jsonify({
                "success": False,
                "message": "Admin privileges required"
            }), 403
        
        # Store staff in g for use in route handlers
        g.current_staff = staff
        return f(*args, **kwargs)
    return decorated_function


# Staff authentication endpoint
@admin.route('/api/admin/login', methods=['POST'])
def staff_login():
    """Staff login endpoint."""
    data = validate_request(staff_login_schema)
    
    username = data.get('username')
    password = data.get('password')
    
    staff = Staff.query.filter_by(username=username).first()
    
    if not staff or not staff.check_password(password):
        current_app.logger.warning(f"Failed login attempt for username: {username}")
        return jsonify({
            "success": False,
            "message": "Invalid credentials"
        }), 401
    
    if not staff.active:
        return jsonify({
            "success": False,
            "message": "Account is disabled"
        }), 401
    
    current_app.logger.info(f"Successful login for user: {username}")
    
    return jsonify({
        "success": True,
        "message": "Login successful",
        "is_admin": staff.is_admin,
        "staff_id": staff.id,
        "name": staff.full_name
    })

# Student management
@admin.route('/api/admin/students', methods=['GET'])
@admin_required
def list_students():
    """Get all students with optional filtering."""
    include_inactive = request.args.get('include_inactive', 'false').lower() == 'true'
    
    query = Student.query
    if not include_inactive:
        query = query.filter_by(active=True)
    
    # Order by name
    query = query.order_by(Student.last_name, Student.first_name)
    students = query.all()
    
    result = []
    for student in students:
        student_data = {
            'id': student.id,
            'first_name': student.first_name,
            'last_name': student.last_name,
            'full_name': student.full_name,
            'date_of_birth': student.date_of_birth.strftime('%Y-%m-%d') if student.date_of_birth else None,
            'active': student.active,
            'is_checked_in': student.is_checked_in(),
            'parents': [{'id': p.id, 'name': p.full_name, 'phone': p.phone_number} for p in student.parents]
        }
        result.append(student_data)
    
    return jsonify(result)


@admin.route('/api/admin/students/<int:id>', methods=['GET'])
@admin_required
def get_student(id):
    """Get a specific student by ID."""
    student = Student.query.get(id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    parents_list = [{
        'id': p.id,
        'first_name': p.first_name,
        'last_name': p.last_name,
        'full_name': p.full_name,
        'phone': p.phone_number,
        'email': p.email,
        'is_authorized_pickup': p.is_authorized_pickup,
        'relationship': p.relationship,
        'emergency_contact': p.emergency_contact
    } for p in student.parents]
    
    result = {
        'id': student.id,
        'first_name': student.first_name,
        'last_name': student.last_name,
        'full_name': student.full_name,
        'date_of_birth': student.date_of_birth.strftime('%Y-%m-%d') if student.date_of_birth else None,
        'notes': student.notes,
        'active': student.active,
        'created_at': student.created_at.strftime('%Y-%m-%d %H:%M:%S'),
        'parents': parents_list
    }
    
    return jsonify(result)


@admin.route('/api/admin/students', methods=['POST'])
@admin_required
def create_student():
    """Create a new student."""
    data = validate_request(student_create_schema)
    
    dob = None
    if data.get('date_of_birth'):
        try:
            dob = datetime.strptime(data.get('date_of_birth'), '%Y-%m-%d').date()
        except ValueError:
            return jsonify({
                'success': False,
                'message': 'Invalid date format for date_of_birth. Use YYYY-MM-DD'
            }), 400
    
    new_student = Student(
        first_name=data.get('first_name'),
        last_name=data.get('last_name'),
        date_of_birth=dob,
        notes=data.get('notes'),
        active=data.get('active', True)
    )
    
    db.session.add(new_student)
    db.session.commit()
    
    # Add parent relationships if provided
    if data.get('parent_ids'):
        for parent_id in data.get('parent_ids'):
            parent = Parent.query.get(parent_id)
            if parent:
                new_student.parents.append(parent)
        db.session.commit()
    
    current_app.logger.info(f"Created student: {new_student.full_name} (ID: {new_student.id})")
    
    return jsonify({
        'success': True,
        'id': new_student.id,
        'message': 'Student created successfully'
    }), 201


@admin.route('/api/admin/students/<int:id>', methods=['PUT'])
@admin_required
def update_student(id):
    """Update an existing student."""
    student = Student.query.get(id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    data = validate_request(student_update_schema)
    
    # Update basic info
    if 'first_name' in data:
        student.first_name = data['first_name']
    if 'last_name' in data:
        student.last_name = data['last_name']
    if 'notes' in data:
        student.notes = data['notes']
    if 'active' in data:
        student.active = data['active']
    
    # Update date of birth if provided
    if 'date_of_birth' in data and data['date_of_birth']:
        try:
            student.date_of_birth = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
        except ValueError:
            return jsonify({
                'success': False,
                'message': 'Invalid date format for date_of_birth. Use YYYY-MM-DD'
            }), 400
    
    # Update parent relationships if provided
    if 'parent_ids' in data:
        student.parents = []
        for parent_id in data['parent_ids']:
            parent = Parent.query.get(parent_id)
            if parent:
                student.parents.append(parent)
    
    db.session.commit()
    
    current_app.logger.info(f"Updated student: {student.full_name} (ID: {student.id})")
    
    return jsonify({
        'success': True,
        'message': 'Student updated successfully'
    })


@admin.route('/api/admin/students/<int:id>', methods=['DELETE'])
@admin_required
def delete_student(id):
    """Soft-delete a student (deactivate)."""
    student = Student.query.get(id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    # Soft delete - just mark as inactive
    student.active = False
    db.session.commit()
    
    current_app.logger.info(f"Deactivated student: {student.full_name} (ID: {student.id})")
    
    return jsonify({
        'success': True,
        'message': 'Student deactivated successfully'
    })

# Parent management
@admin.route('/api/admin/parents', methods=['GET'])
@admin_required
def list_parents():
    """Get all parents."""
    parents = Parent.query.order_by(Parent.last_name, Parent.first_name).all()
    result = []
    
    for parent in parents:
        parent_data = {
            'id': parent.id,
            'first_name': parent.first_name,
            'last_name': parent.last_name,
            'full_name': parent.full_name,
            'phone_number': parent.phone_number,
            'email': parent.email,
            'is_authorized_pickup': parent.is_authorized_pickup,
            'relationship': parent.relationship,
            'emergency_contact': parent.emergency_contact,
            'students': [{'id': s.id, 'name': s.full_name} for s in parent.students]
        }
        result.append(parent_data)
    
    return jsonify(result)


@admin.route('/api/admin/parents/<int:id>', methods=['GET'])
@admin_required
def get_parent(id):
    """Get a specific parent by ID."""
    parent = Parent.query.get(id)
    if not parent:
        return jsonify({
            'success': False,
            'message': 'Parent not found'
        }), 404
    
    result = {
        'id': parent.id,
        'first_name': parent.first_name,
        'last_name': parent.last_name,
        'full_name': parent.full_name,
        'phone_number': parent.phone_number,
        'email': parent.email,
        'pin': parent.pin,
        'is_authorized_pickup': parent.is_authorized_pickup,
        'relationship': parent.relationship,
        'emergency_contact': parent.emergency_contact,
        'created_at': parent.created_at.strftime('%Y-%m-%d %H:%M:%S'),
        'students': [{'id': s.id, 'name': s.full_name} for s in parent.students]
    }
    
    return jsonify(result)


@admin.route('/api/admin/parents', methods=['POST'])
@admin_required
def create_parent():
    """Create a new parent."""
    data = validate_request(parent_create_schema)
    
    # Check for duplicate phone number
    existing_parent = Parent.query.filter_by(phone_number=data.get('phone_number')).first()
    if existing_parent:
        return jsonify({
            'success': False,
            'message': 'A parent with this phone number already exists'
        }), 409
    
    new_parent = Parent(
        first_name=data.get('first_name'),
        last_name=data.get('last_name'),
        phone_number=data.get('phone_number'),
        email=data.get('email'),
        pin=data.get('pin'),
        is_authorized_pickup=data.get('is_authorized_pickup', True),
        relationship=data.get('relationship'),
        emergency_contact=data.get('emergency_contact', False)
    )
    
    db.session.add(new_parent)
    db.session.commit()
    
    # Add student relationships if provided
    if data.get('student_ids'):
        for student_id in data.get('student_ids'):
            student = Student.query.get(student_id)
            if student:
                new_parent.students.append(student)
        db.session.commit()
    
    current_app.logger.info(f"Created parent: {new_parent.full_name} (ID: {new_parent.id})")
    
    return jsonify({
        'success': True,
        'id': new_parent.id,
        'message': 'Parent created successfully'
    }), 201


@admin.route('/api/admin/parents/<int:id>', methods=['PUT'])
@admin_required
def update_parent(id):
    """Update an existing parent."""
    parent = Parent.query.get(id)
    if not parent:
        return jsonify({
            'success': False,
            'message': 'Parent not found'
        }), 404
    
    data = validate_request(parent_update_schema)
    
    # Check for duplicate phone number if changing it
    if 'phone_number' in data and data['phone_number'] != parent.phone_number:
        existing_parent = Parent.query.filter_by(phone_number=data['phone_number']).first()
        if existing_parent:
            return jsonify({
                'success': False,
                'message': 'A parent with this phone number already exists'
            }), 409
    
    # Update fields
    if 'first_name' in data:
        parent.first_name = data['first_name']
    if 'last_name' in data:
        parent.last_name = data['last_name']
    if 'phone_number' in data:
        parent.phone_number = data['phone_number']
    if 'email' in data:
        parent.email = data['email']
    if 'pin' in data:
        parent.pin = data['pin']
    if 'is_authorized_pickup' in data:
        parent.is_authorized_pickup = data['is_authorized_pickup']
    if 'relationship' in data:
        parent.relationship = data['relationship']
    if 'emergency_contact' in data:
        parent.emergency_contact = data['emergency_contact']
    
    # Update student relationships if provided
    if 'student_ids' in data:
        parent.students = []
        for student_id in data['student_ids']:
            student = Student.query.get(student_id)
            if student:
                parent.students.append(student)
    
    db.session.commit()
    
    current_app.logger.info(f"Updated parent: {parent.full_name} (ID: {parent.id})")
    
    return jsonify({
        'success': True,
        'message': 'Parent updated successfully'
    })


@admin.route('/api/admin/parents/<int:id>', methods=['DELETE'])
@admin_required
def delete_parent(id):
    """Delete a parent."""
    parent = Parent.query.get(id)
    if not parent:
        return jsonify({
            'success': False,
            'message': 'Parent not found'
        }), 404
    
    parent_name = parent.full_name
    
    # Remove relationships with students first
    parent.students = []
    
    # Delete the parent
    db.session.delete(parent)
    db.session.commit()
    
    current_app.logger.info(f"Deleted parent: {parent_name} (ID: {id})")
    
    return jsonify({
        'success': True,
        'message': 'Parent deleted successfully'
    })

# Staff management
@admin.route('/api/admin/staff', methods=['GET'])
@admin_required
def list_staff():
    """Get all staff members."""
    staff_members = Staff.query.order_by(Staff.last_name, Staff.first_name).all()
    result = []
    
    for staff in staff_members:
        staff_data = {
            'id': staff.id,
            'username': staff.username,
            'first_name': staff.first_name,
            'last_name': staff.last_name,
            'full_name': staff.full_name,
            'email': staff.email,
            'is_admin': staff.is_admin,
            'active': staff.active
        }
        result.append(staff_data)
    
    return jsonify(result)


@admin.route('/api/admin/staff/<int:id>', methods=['GET'])
@admin_required
def get_staff(id):
    """Get a specific staff member by ID."""
    staff = Staff.query.get(id)
    if not staff:
        return jsonify({
            'success': False,
            'message': 'Staff member not found'
        }), 404
    
    result = {
        'id': staff.id,
        'username': staff.username,
        'first_name': staff.first_name,
        'last_name': staff.last_name,
        'full_name': staff.full_name,
        'email': staff.email,
        'is_admin': staff.is_admin,
        'active': staff.active
    }
    
    return jsonify(result)


@admin.route('/api/admin/staff', methods=['POST'])
@admin_required
def create_staff():
    """Create a new staff member."""
    data = validate_request(staff_create_schema)
    
    # Check if username already exists
    if Staff.query.filter_by(username=data.get('username')).first():
        return jsonify({
            'success': False,
            'message': 'Username already exists'
        }), 409
    
    new_staff = Staff(
        username=data.get('username'),
        first_name=data.get('first_name', ''),
        last_name=data.get('last_name', ''),
        email=data.get('email'),
        is_admin=data.get('is_admin', False),
        active=data.get('active', True)
    )
    
    new_staff.set_password(data.get('password'))
    
    db.session.add(new_staff)
    db.session.commit()
    
    current_app.logger.info(f"Created staff: {new_staff.username} (ID: {new_staff.id})")
    
    return jsonify({
        'success': True,
        'id': new_staff.id,
        'message': 'Staff member created successfully'
    }), 201


@admin.route('/api/admin/staff/<int:id>', methods=['PUT'])
@admin_required
def update_staff(id):
    """Update an existing staff member."""
    staff = Staff.query.get(id)
    if not staff:
        return jsonify({
            'success': False,
            'message': 'Staff member not found'
        }), 404
    
    data = request.get_json() or {}
    
    # Check if username already exists (if changing)
    if 'username' in data and data['username'] != staff.username:
        if Staff.query.filter_by(username=data['username']).first():
            return jsonify({
                'success': False,
                'message': 'Username already exists'
            }), 409
        staff.username = data['username']
    
    # Update fields
    if 'first_name' in data:
        staff.first_name = data['first_name']
    if 'last_name' in data:
        staff.last_name = data['last_name']
    if 'email' in data:
        staff.email = data['email']
    if 'is_admin' in data:
        staff.is_admin = data['is_admin']
    if 'active' in data:
        staff.active = data['active']
    if 'password' in data and data['password']:
        staff.set_password(data['password'])
    
    db.session.commit()
    
    current_app.logger.info(f"Updated staff: {staff.username} (ID: {staff.id})")
    
    return jsonify({
        'success': True,
        'message': 'Staff member updated successfully'
    })


@admin.route('/api/admin/staff/<int:id>', methods=['DELETE'])
@admin_required
def delete_staff(id):
    """Soft-delete a staff member (deactivate)."""
    staff = Staff.query.get(id)
    if not staff:
        return jsonify({
            'success': False,
            'message': 'Staff member not found'
        }), 404
    
    # Don't allow deleting yourself
    if hasattr(g, 'current_staff') and g.current_staff.id == id:
        return jsonify({
            'success': False,
            'message': 'Cannot deactivate your own account'
        }), 400
    
    # Soft delete
    staff.active = False
    db.session.commit()
    
    current_app.logger.info(f"Deactivated staff: {staff.username} (ID: {staff.id})")
    
    return jsonify({
        'success': True,
        'message': 'Staff member deactivated successfully'
    })


# Reports
@admin.route('/api/admin/daily-status', methods=['GET'])
@admin_required
def admin_daily_status():
    """Get summary of daily status for dashboard."""
    today = datetime.utcnow().date()
    
    # Get all active students
    total_active = Student.query.filter_by(active=True).count()
    
    # Get today's records
    records = DailyRecord.query.filter_by(date=today).all()
    
    present = sum(1 for r in records if r.check_in_time and not r.check_out_time)
    checked_out = sum(1 for r in records if r.check_in_time and r.check_out_time)
    checked_in_count = sum(1 for r in records if r.check_in_time)
    
    return jsonify({
        'date': today.strftime('%Y-%m-%d'),
        'total_students': total_active,
        'present': present,
        'checked_out': checked_out,
        'absent': total_active - checked_in_count
    })


@admin.route('/api/admin/reports/daily', methods=['GET'])
@admin_required
def daily_report():
    """Get daily attendance report."""
    report_date_str = request.args.get('date')
    
    try:
        if report_date_str:
            report_date = datetime.strptime(report_date_str, '%Y-%m-%d').date()
        else:
            report_date = datetime.utcnow().date()
    except ValueError:
        return jsonify({
            'success': False,
            'message': 'Invalid date format. Use YYYY-MM-DD'
        }), 400
    
    # Get all records for the date
    records = DailyRecord.query.filter_by(date=report_date).all()
    
    result = {
        'date': report_date.strftime('%Y-%m-%d'),
        'total_students': len(records),
        'checked_in': sum(1 for r in records if r.check_in_time),
        'checked_out': sum(1 for r in records if r.check_out_time),
        'still_present': sum(1 for r in records if r.check_in_time and not r.check_out_time),
        'records': []
    }
    
    for record in records:
        student = Student.query.get(record.student_id)
        
        record_data = {
            'student_id': record.student_id,
            'student_name': student.full_name if student else 'Unknown',
            'check_in_time': record.check_in_time.strftime('%H:%M:%S') if record.check_in_time else None,
            'check_in_by': record.check_in_by,
            'check_out_time': record.check_out_time.strftime('%H:%M:%S') if record.check_out_time else None,
            'check_out_by': record.check_out_by,
            'duration_minutes': round((record.check_out_time - record.check_in_time).total_seconds() / 60, 1) if record.check_in_time and record.check_out_time else None
        }
        
        result['records'].append(record_data)
    
    return jsonify(result)


@admin.route('/api/admin/reports/student/<int:id>', methods=['GET'])
@admin_required
def student_report(id):
    """Get attendance report for a specific student."""
    student = Student.query.get(id)
    if not student:
        return jsonify({
            'success': False,
            'message': 'Student not found'
        }), 404
    
    # Get date range from request
    start_date_str = request.args.get('start_date')
    end_date_str = request.args.get('end_date')
    
    try:
        if start_date_str:
            start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        else:
            # Default to 30 days ago
            start_date = (datetime.utcnow() - timedelta(days=30)).date()
        
        if end_date_str:
            end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        else:
            end_date = datetime.utcnow().date()
    except ValueError:
        return jsonify({
            'success': False,
            'message': 'Invalid date format. Use YYYY-MM-DD'
        }), 400
    
    # Get records for date range
    records = DailyRecord.query.filter(
        DailyRecord.student_id == id,
        DailyRecord.date >= start_date,
        DailyRecord.date <= end_date
    ).order_by(DailyRecord.date.desc()).all()
    
    record_list = []
    total_duration = 0
    
    for record in records:
        duration = None
        if record.check_in_time and record.check_out_time:
            duration = round((record.check_out_time - record.check_in_time).total_seconds() / 60, 1)
            total_duration += duration
        
        record_data = {
            'date': record.date.strftime('%Y-%m-%d'),
            'check_in_time': record.check_in_time.strftime('%H:%M:%S') if record.check_in_time else None,
            'check_in_by': record.check_in_by,
            'check_out_time': record.check_out_time.strftime('%H:%M:%S') if record.check_out_time else None,
            'check_out_by': record.check_out_by,
            'duration_minutes': duration,
            'notes': f"{record.check_in_notes or ''} | {record.check_out_notes or ''}".strip(' |')
        }
        record_list.append(record_data)
    
    days_present = sum(1 for r in records if r.check_in_time)
    
    result = {
        'student_id': student.id,
        'student_name': student.full_name,
        'date_range': {
            'start': start_date.strftime('%Y-%m-%d'),
            'end': end_date.strftime('%Y-%m-%d')
        },
        'total_days': len(records),
        'days_present': days_present,
        'average_duration_minutes': round(total_duration / days_present, 1) if days_present > 0 else 0,
        'total_hours': round(total_duration / 60, 1),
        'records': record_list
    }
    
    return jsonify(result)