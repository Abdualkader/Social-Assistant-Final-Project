"""
Core API Views for Social Assistant Platform.
Week 1: Health check endpoint and system status.
"""

from datetime import datetime, timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.http import JsonResponse

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """
    GET /api/health/
    Health-check endpoint validating backend server status.
    Expected response contains status: 'ok'.
    """
    db_status = "connected"
    db_engine = "unknown"
    db_name = None
    try:
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        db_engine = connection.vendor
        db_name = str(connection.settings_dict.get('NAME'))
    except Exception as e:
        db_status = f"error: {str(e)}"

    return Response({
        "status": "ok",
        "project": "Social Assistant Platform for Parents of Children with ASD",
        "version": "1.0.0",
        "environment": "development",
        "database": {
            "status": db_status,
            "engine": db_engine,
            "name": db_name,
        },
        "timestamp": datetime.now(timezone.utc).isoformat()
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def api_root(request):
    """
    GET /api/
    Root API navigation summary.
    """
    return Response({
        "name": "Social Assistant Platform API",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "health": "/api/health/",
            "v1_catalog": "/api/v1/",
            "v1_schema": "/api/v1/schema/"
        }
    }, status=status.HTTP_200_OK)


def custom_404_handler(request, exception=None):
    """Return JSON response for 404 errors on API routes."""
    return JsonResponse({
        "error": "Not Found",
        "message": "The requested API endpoint was not found.",
        "status_code": 404
    }, status=404)


def custom_500_handler(request):
    """Return JSON response for 500 server errors."""
    return JsonResponse({
        "error": "Internal Server Error",
        "message": "An unexpected server error occurred.",
        "status_code": 500
    }, status=500)
