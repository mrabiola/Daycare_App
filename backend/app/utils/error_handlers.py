from flask import jsonify, current_app
from werkzeug.exceptions import HTTPException
from marshmallow import ValidationError
from sqlalchemy.exc import IntegrityError, OperationalError
from app import db
import traceback


class APIError(Exception):
    """Base class for API errors."""
    def __init__(self, message, status_code=400, payload=None, error_code=None):
        super().__init__()
        self.message = message
        self.status_code = status_code
        self.payload = payload
        self.error_code = error_code

    def to_dict(self):
        rv = dict(self.payload or ())
        rv['message'] = self.message
        rv['success'] = False
        if self.error_code:
            rv['error_code'] = self.error_code
        return rv


class NotFoundError(APIError):
    """Resource not found error."""
    def __init__(self, message="Resource not found", resource=None):
        super().__init__(
            message=f"{resource} not found" if resource else message,
            status_code=404,
            error_code="NOT_FOUND"
        )


class ValidationError(APIError):
    """Input validation error."""
    def __init__(self, message="Validation failed", errors=None):
        super().__init__(
            message=message,
            status_code=400,
            payload={'errors': errors} if errors else None,
            error_code="VALIDATION_ERROR"
        )


class AuthenticationError(APIError):
    """Authentication failed error."""
    def __init__(self, message="Authentication required"):
        super().__init__(
            message=message,
            status_code=401,
            error_code="AUTH_REQUIRED"
        )


class AuthorizationError(APIError):
    """Authorization failed error."""
    def __init__(self, message="Access denied"):
        super().__init__(
            message=message,
            status_code=403,
            error_code="ACCESS_DENIED"
        )


class ConflictError(APIError):
    """Resource conflict error."""
    def __init__(self, message="Resource conflict"):
        super().__init__(
            message=message,
            status_code=409,
            error_code="CONFLICT"
        )


def register_error_handlers(app):
    """Register error handlers for the application."""
    
    @app.errorhandler(APIError)
    def handle_api_error(error):
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        response = jsonify({
            'message': error.description,
            'success': False,
            'error_code': 'HTTP_ERROR'
        })
        response.status_code = error.code
        return response

    @app.errorhandler(ValidationError)
    def handle_marshmallow_validation_error(error):
        """Handle Marshmallow validation errors."""
        response = jsonify({
            'message': 'Validation failed',
            'success': False,
            'error_code': 'VALIDATION_ERROR',
            'errors': error.messages if hasattr(error, 'messages') else str(error)
        })
        response.status_code = 400
        return response

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(error):
        """Handle database integrity errors."""
        db.session.rollback()
        current_app.logger.error(f"Database integrity error: {error}")
        response = jsonify({
            'message': 'Database integrity error. This may be a duplicate entry.',
            'success': False,
            'error_code': 'INTEGRITY_ERROR'
        })
        response.status_code = 409
        return response

    @app.errorhandler(OperationalError)
    def handle_operational_error(error):
        """Handle database operational errors."""
        db.session.rollback()
        current_app.logger.error(f"Database operational error: {error}")
        response = jsonify({
            'message': 'Database error. Please try again later.',
            'success': False,
            'error_code': 'DATABASE_ERROR'
        })
        response.status_code = 503
        return response

    @app.errorhandler(Exception)
    def handle_generic_error(error):
        """Handle all other unhandled errors."""
        db.session.rollback()
        current_app.logger.error(f"Unhandled error: {error}\n{traceback.format_exc()}")
        response = jsonify({
            'message': 'An unexpected error occurred.',
            'success': False,
            'error_code': 'INTERNAL_ERROR'
        })
        response.status_code = 500
        return response 