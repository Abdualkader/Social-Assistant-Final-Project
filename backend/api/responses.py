"""
Standardized API Response Envelopes
Provides consistent JSON response formats across all API v1 endpoints:
- Success: { "success": true, "data": ..., "meta": ... }
- Error: { "success": false, "error": { "message": ..., "details": ... } }
"""

from rest_framework.response import Response
from rest_framework import status


def success_response(data=None, message=None, status_code=status.HTTP_200_OK, meta=None):
    """
    Constructs a uniform successful API response.
    """
    payload = {
        "success": True,
        "data": data if data is not None else {}
    }
    if message:
        payload["message"] = message
    if meta:
        payload["meta"] = meta
        
    return Response(payload, status=status_code)


def error_response(message="Request could not be processed", details=None, status_code=status.HTTP_400_BAD_REQUEST, code=None):
    """
    Constructs a uniform error API response.
    """
    error_payload = {
        "message": message
    }
    if code:
        error_payload["code"] = code
    if details is not None:
        error_payload["details"] = details

    return Response(
        {
            "success": False,
            "error": error_payload
        },
        status=status_code
    )
