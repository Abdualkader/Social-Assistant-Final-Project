"""
Centralized Error Handling & Exception Translation
Catches DRF exceptions and uncaught server errors, returning standardized JSON error payloads.
"""

import logging
from django.core.exceptions import PermissionDenied, ObjectDoesNotExist
from django.db import IntegrityError, DatabaseError
from django.http import Http404
from rest_framework.views import exception_handler
from rest_framework import exceptions, status
from rest_framework.response import Response

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Centralized DRF exception handler ensuring all errors follow:
    {
        "success": false,
        "error": {
            "message": "...",
            "code": "...",
            "details": ...
        }
    }
    """
    # Map Django standard exceptions to DRF exceptions where appropriate
    if isinstance(exc, Http404) or isinstance(exc, ObjectDoesNotExist):
        exc = exceptions.NotFound(detail="Requested resource was not found.")
    elif isinstance(exc, PermissionDenied):
        exc = exceptions.PermissionDenied(detail="You do not have permission to access this resource.")
    elif isinstance(exc, IntegrityError):
        logger.warning(f"Database IntegrityError: {str(exc)}")
        return Response(
            {
                "success": False,
                "error": {
                    "message": "Database integrity constraint violated.",
                    "code": "INTEGRITY_ERROR",
                    "details": "A record with matching unique constraints already exists or a foreign key was invalid."
                }
            },
            status=status.HTTP_409_CONFLICT
        )
    elif isinstance(exc, DatabaseError):
        logger.error(f"Database Error: {str(exc)}", exc_info=True)
        return Response(
            {
                "success": False,
                "error": {
                    "message": "Database query error occurred.",
                    "code": "DATABASE_ERROR"
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    # Call REST framework's default exception handler to get standard response
    response = exception_handler(exc, context)

    if response is not None:
        error_code = "API_ERROR"
        message = "An error occurred while processing the request."
        details = None

        if isinstance(exc, exceptions.ValidationError):
            error_code = "VALIDATION_ERROR"
            message = "Request validation failed. Please check the submitted fields."
            details = response.data
        elif isinstance(exc, exceptions.NotFound):
            error_code = "NOT_FOUND"
            message = response.data.get('detail', 'Resource not found.') if isinstance(response.data, dict) else str(response.data)
        elif isinstance(exc, (exceptions.AuthenticationFailed, exceptions.NotAuthenticated)):
            custom_code = getattr(getattr(exc, 'detail', None), 'code', None) or getattr(exc, 'code', None)
            if custom_code and str(custom_code) not in ('authentication_failed', 'not_authenticated'):
                error_code = str(custom_code).upper()
            else:
                error_code = "UNAUTHORIZED"
            message = response.data.get('detail', 'Authentication credentials were not provided or are invalid.') if isinstance(response.data, dict) else str(response.data)
        elif isinstance(exc, exceptions.PermissionDenied):
            error_code = "FORBIDDEN"
            message = response.data.get('detail', 'You do not have permission to perform this action.') if isinstance(response.data, dict) else str(response.data)
        elif isinstance(exc, exceptions.MethodNotAllowed):
            error_code = "METHOD_NOT_ALLOWED"
            message = response.data.get('detail', f"Method '{context.get('request').method}' not allowed.") if isinstance(response.data, dict) else str(response.data)
        else:
            if isinstance(response.data, dict) and 'detail' in response.data:
                message = response.data['detail']
            else:
                details = response.data

        response.data = {
            "success": False,
            "error": {
                "message": message,
                "code": error_code,
                "details": details
            }
        }
        return response

    # Unhandled server exceptions (500) - Never expose stack trace to client
    logger.error(f"Unhandled Exception: {str(exc)}", exc_info=True)
    return Response(
        {
            "success": False,
            "error": {
                "message": "An internal server error occurred.",
                "code": "INTERNAL_SERVER_ERROR"
            }
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR
    )
