from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS

# Initialize extensions
db = SQLAlchemy()
migrate = Migrate()

def create_app():
    app = Flask(__name__)
    
    # Load config
    from app.config import Config
    app.config.from_object(Config)
    
    # Initialize extensions with app
    db.init_app(app)
    migrate.init_app(app, db)
    CORS(app)
    
    # Set up logging
    from app.utils.logger import setup_logger
    setup_logger(app)
    
    # Set up security
    from app.utils.security import setup_security
    limiter, validate_input = setup_security(app)
    app.limiter = limiter
    app.validate_input = validate_input
    
    # Register error handlers
    from app.utils.error_handlers import register_error_handlers
    register_error_handlers(app)
    
    # Register blueprints
    from app.routes import main
    app.register_blueprint(main)

    # Register admin blueprint 
    from app.admin_routes import admin
    app.register_blueprint(admin)
    
    # Initialize API documentation
    from app.api import api
    api.init_app(app)
    
    return app