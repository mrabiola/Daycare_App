from flask import request, jsonify
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from functools import wraps
import re

def setup_security(app):
    """Configure security middleware for the application."""
    
    # Set up rate limiting
    limiter = Limiter(
        app=app,
        key_func=get_remote_address,
        default_limits=["200 per day", "50 per hour"]
    )

    # Configure CORS
    app.config['CORS_HEADERS'] = 'Content-Type'
    
    # Add security headers
    @app.after_request
    def add_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'SAMEORIGIN'
        response.headers['X-XSS-Protection'] = '1; mode=block'
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
        return response

    # Input validation decorator
    def validate_input(schema):
        def decorator(f):
            @wraps(f)
            def decorated_function(*args, **kwargs):
                if not request.is_json:
                    return jsonify({"error": "Content-Type must be application/json"}), 400
                
                data = request.get_json()
                for field, rules in schema.items():
                    if field not in data:
                        return jsonify({"error": f"Missing required field: {field}"}), 400
                    
                    value = data[field]
                    if 'type' in rules:
                        if not isinstance(value, rules['type']):
                            return jsonify({"error": f"Invalid type for {field}"}), 400
                    
                    if 'pattern' in rules:
                        if not re.match(rules['pattern'], str(value)):
                            return jsonify({"error": f"Invalid format for {field}"}), 400
                
                return f(*args, **kwargs)
            return decorated_function
        return decorator

    return limiter, validate_input 