from app import create_app, db
from app.models import Student, Parent, DailyRecord, Staff
from datetime import datetime, timedelta

app = create_app()

def init_db():
    with app.app_context():
        # Create tables
        db.create_all()
        
        # Check if there's already data
        if Student.query.count() > 0:
            print("Database already has data, skipping initialization")
            return
        
        print("Initializing database with sample data...")
        
        # Create admin user first
        admin = Staff(
            username="admin",
            first_name="Admin",
            last_name="User",
            email="admin@daycare.com",
            is_admin=True
        )
        admin.set_password("adminpass")  # In production, use a secure password
        
        staff = Staff(
            username="staff",
            first_name="Staff",
            last_name="User",
            email="staff@daycare.com",
            is_admin=False
        )
        staff.set_password("staffpass")  # In production, use a secure password
        
        # Create parents
        parent1 = Parent(
            first_name="John",
            last_name="Doe",
            phone_number="555-123-4567",
            email="john@example.com",
            pin="1234",
            is_authorized_pickup=True,
            relationship="Father"
        )
        
        parent2 = Parent(
            first_name="Jane",
            last_name="Smith",
            phone_number="555-987-6543",
            email="jane@example.com",
            pin="5678",
            is_authorized_pickup=True,
            relationship="Mother"
        )
        
        parent3 = Parent(
            first_name="Bob",
            last_name="Johnson",
            phone_number="555-246-8024",
            email="bob@example.com",
            pin="9012",
            is_authorized_pickup=True,
            relationship="Father"
        )
        
        grandparent = Parent(
            first_name="Mary",
            last_name="Williams",
            phone_number="555-135-7913",
            email="mary@example.com",
            pin="3456",
            is_authorized_pickup=True,
            relationship="Grandmother",
            emergency_contact=True
        )
        
        # Create students
        student1 = Student(
            first_name="Emily",
            last_name="Doe",
            date_of_birth=datetime(2019, 5, 15).date(),
            notes="Allergic to peanuts"
        )
        
        student2 = Student(
            first_name="Michael",
            last_name="Smith",
            date_of_birth=datetime(2019, 8, 22).date()
        )
        
        student3 = Student(
            first_name="Sophia",
            last_name="Johnson",
            date_of_birth=datetime(2018, 11, 3).date(),
            notes="Needs inhaler for asthma"
        )
        
        # Set up parent-child relationships
        student1.parents.append(parent1)  # Emily's father
        student1.parents.append(grandparent)  # Emily's grandmother
        
        student2.parents.append(parent2)  # Michael's mother
        
        student3.parents.append(parent3)  # Sophia's father
        student3.parents.append(grandparent)  # Sophia's grandmother (shared grandparent)
        
        # Create some check-in/check-out records for the past week
        today = datetime.utcnow().date()
        
        # For the past 5 days
        for i in range(5):
            record_date = today - timedelta(days=i)
            
            # Only create records for weekdays (Mon-Fri)
            weekday = record_date.weekday()
            if weekday < 5:  # 0-4 are Monday to Friday
                # Emily's record
                if i < 3:  # Present for the last 3 days
                    emily_record = DailyRecord(
                        student=student1,
                        date=record_date,
                        check_in_time=datetime.combine(record_date, datetime.min.time()) + timedelta(hours=8, minutes=30),
                        check_in_by="John Doe",
                        check_out_time=datetime.combine(record_date, datetime.min.time()) + timedelta(hours=17, minutes=15),
                        check_out_by="John Doe",
                        parent=parent1
                    )
                    db.session.add(emily_record)
                
                # Michael's record
                michael_record = DailyRecord(
                    student=student2,
                    date=record_date,
                    check_in_time=datetime.combine(record_date, datetime.min.time()) + timedelta(hours=9, minutes=0),
                    check_in_by="Jane Smith"
                )
                
                # Add checkout except for today if it's a weekday
                if i > 0 or (today.weekday() >= 5):
                    michael_record.check_out_time = datetime.combine(record_date, datetime.min.time()) + timedelta(hours=16, minutes=45)
                    michael_record.check_out_by = "Jane Smith"
                    michael_record.parent = parent2
                
                db.session.add(michael_record)
                
                # Sophia's records (absent on some days)
                if i % 2 == 0:  # Present every other day
                    sophia_record = DailyRecord(
                        student=student3,
                        date=record_date,
                        check_in_time=datetime.combine(record_date, datetime.min.time()) + timedelta(hours=8, minutes=15),
                        check_in_by="Bob Johnson",
                        check_out_time=datetime.combine(record_date, datetime.min.time()) + timedelta(hours=16, minutes=30),
                        check_out_by="Mary Williams",
                        parent=grandparent
                    )
                    db.session.add(sophia_record)
        
        # Add all to database
        db.session.add_all([
            admin, staff,
            parent1, parent2, parent3, grandparent,
            student1, student2, student3
        ])
        
        db.session.commit()
        
        print("Database initialized with sample data")
        print("Admin login: username='admin', password='adminpass'")
        print("Staff login: username='staff', password='staffpass'")

if __name__ == '__main__':
    init_db()