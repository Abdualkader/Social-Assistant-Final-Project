"""
URL configuration for Social Assistant Platform backend.
"""

from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    # Core API endpoints (including Week 1 health check /api/health/)
    path('api/', include('core.urls')),
    # Versioned API v1 Foundation
    path('api/v1/', include('api.urls')),
]

handler404 = 'core.views.custom_404_handler'
handler500 = 'core.views.custom_500_handler'

