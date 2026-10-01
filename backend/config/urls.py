"""
URL configuration for Social Assistant Platform backend.
"""

from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    # Core API endpoints (including health check)
    path('api/', include('core.urls')),
]

handler404 = 'core.views.custom_404_handler'
handler500 = 'core.views.custom_500_handler'

