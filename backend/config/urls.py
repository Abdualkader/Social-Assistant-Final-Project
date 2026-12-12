"""
URL configuration for Social Assistant Platform backend.
"""

from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve as static_serve
from core import views as core_views

urlpatterns = [
    path('', core_views.serve_frontend_index, name='frontend-index'),
    path('admin/', admin.site.urls),
    # Core API endpoints (including Week 1 health check /api/health/)
    path('api/', include('core.urls')),
    # Versioned API v1 Foundation
    path('api/v1/', include('api.urls')),
    # Serve frontend SPA static assets (css/, js/, img/) for PythonAnywhere & single-server mode
    re_path(
        r'^(?P<path>(?:css|js|img)/.+)$',
        static_serve,
        {'document_root': settings.FRONTEND_DIR},
    ),
]

handler404 = 'core.views.custom_404_handler'
handler500 = 'core.views.custom_500_handler'

