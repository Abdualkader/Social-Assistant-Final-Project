"""
URL mappings for the Core app.
"""

from django.urls import path, re_path
from . import views

urlpatterns = [
    path('', views.api_root, name='api-root'),
    # Support both /api/health and /api/health/
    re_path(r'^health/?$', views.health_check, name='health-check'),
]
