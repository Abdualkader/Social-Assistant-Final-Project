"""
URL configuration for Social Assistant Platform backend.
"""

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404
from django.urls import include, path, re_path
from django.views.static import serve


def spa_index_view(request):
    """Serves the single-page frontend entry point on the root URL."""
    index_path = settings.FRONTEND_DIR / 'index.html'
    if not index_path.exists():
        raise Http404("Frontend entry point not found.")
    return FileResponse(open(index_path, 'rb'), content_type='text/html; charset=utf-8')


def frontend_asset_view(request, asset_dir, path):
    """Serves frontend css/js/img static assets cleanly if not intercepted by web-server static rules."""
    target_root = settings.FRONTEND_DIR / asset_dir
    return serve(request, path, document_root=str(target_root))


urlpatterns = [
    path('', spa_index_view, name='spa-index'),
    path('admin/', admin.site.urls),
    # Core API endpoints (including health check /api/health/)
    path('api/', include('core.urls')),
    # Versioned API v1 Foundation
    path('api/v1/', include('api.urls')),
    re_path(r'^(?P<asset_dir>css|js|img)/(?P<path>.*)$', frontend_asset_view, name='frontend-assets'),
]

handler404 = 'core.views.custom_404_handler'
handler500 = 'core.views.custom_500_handler'

