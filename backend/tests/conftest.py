import pytest
from app import create_app, db
from app.models import User, Child, Attendance, Payment, Activity, ActivityLog

@pytest.fixture
def app():
    """Create and configure a new app instance for each test."""
    app = create_app()
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture
def client(app):
    """Create a test client for the app."""
    return app.test_client()

@pytest.fixture
def runner(app):
    """Create a test runner for the app's CLI commands."""
    return app.test_cli_runner()

@pytest.fixture
def sample_user(app):
    """Create a sample user for testing."""
    user = User(
        username='testuser',
        email='test@example.com',
        role='admin'
    )
    user.set_password('testpass123')
    db.session.add(user)
    db.session.commit()
    return user

@pytest.fixture
def sample_child(app, sample_user):
    """Create a sample child for testing."""
    child = Child(
        first_name='John',
        last_name='Doe',
        date_of_birth='2020-01-01',
        parent_id=sample_user.id
    )
    db.session.add(child)
    db.session.commit()
    return child

@pytest.fixture
def auth_headers(app, sample_user):
    """Create authentication headers for testing."""
    with app.test_client() as client:
        response = client.post('/api/auth/login', json={
            'username': 'testuser',
            'password': 'testpass123'
        })
        token = response.json['token']
        return {'Authorization': f'Bearer {token}'} 