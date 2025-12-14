from datetime import datetime
from app import db
from werkzeug.security import generate_password_hash, check_password_hash

# Association table for parent-student relationship (many-to-many)
parent_student = db.Table('parent_student',
    db.Column('parent_id', db.Integer, db.ForeignKey('parent.id')),
    db.Column('student_id', db.Integer, db.ForeignKey('student.id'))
)

class Student(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    active = db.Column(db.Boolean, default=True)  # To mark if student is active or not
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    parents = db.relationship('Parent', secondary=parent_student, 
                             backref=db.backref('students', lazy='dynamic'))
    daily_records = db.relationship('DailyRecord', backref='student', lazy='dynamic')
    
    def __repr__(self):
        return f'<Student {self.first_name} {self.last_name}>'
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def is_checked_in(self):
        """Check if student is currently checked in but not checked out today"""
        today = datetime.utcnow().date()
        latest_record = self.daily_records.filter_by(date=today).first()
        return latest_record and latest_record.check_in_time and not latest_record.check_out_time

class Parent(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    phone_number = db.Column(db.String(20), nullable=False, index=True)
    email = db.Column(db.String(120), nullable=True)
    pin = db.Column(db.String(6), nullable=True)  # PIN for check-out verification
    is_authorized_pickup = db.Column(db.Boolean, default=True)  # Can this parent pick up children
    relationship = db.Column(db.String(50), nullable=True)  # e.g., Mother, Father, Guardian
    emergency_contact = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<Parent {self.first_name} {self.last_name}>'
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

class DailyRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.id'), nullable=False)
    date = db.Column(db.Date, default=datetime.utcnow().date, nullable=False)
    
    # Check-in information
    check_in_time = db.Column(db.DateTime, nullable=True)
    check_in_by = db.Column(db.String(100), nullable=True)  # Staff name
    check_in_notes = db.Column(db.Text, nullable=True)
    
    # Check-out information
    check_out_time = db.Column(db.DateTime, nullable=True)
    check_out_by = db.Column(db.String(100), nullable=True)  # Name of person picking up
    check_out_notes = db.Column(db.Text, nullable=True)
    
    # Parent who picked up the child (if applicable)
    parent_id = db.Column(db.Integer, db.ForeignKey('parent.id'), nullable=True)
    parent = db.relationship('Parent', backref='pickups')
    
    def __repr__(self):
        return f'<DailyRecord {self.student.full_name if self.student else self.student_id} on {self.date}>'
    
    @property
    def is_complete(self):
        """Record has both check-in and check-out"""
        return bool(self.check_in_time and self.check_out_time)
    
    @property
    def duration(self):
        """Calculate time duration between check-in and check-out"""
        if self.check_in_time and self.check_out_time:
            return (self.check_out_time - self.check_in_time).total_seconds() / 3600  # hours
        return None

class Staff(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(512), nullable=False)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    is_admin = db.Column(db.Boolean, default=False)
    active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<Staff {self.username}>'
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
        
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)