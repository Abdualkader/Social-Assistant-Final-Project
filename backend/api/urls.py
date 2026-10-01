"""
API v1 URL Configuration
Maps all versioned endpoints for Social Assistant Platform API v1.
"""

from django.urls import path
from rest_framework.schemas import get_schema_view
from api.views import child_views, activity_views, behavior_views, activity_log_views, placeholder_views

urlpatterns = [
    # API v1 Discovery Catalog & Health
    path('', placeholder_views.api_v1_index, name='v1-index'),
    path('health/', placeholder_views.v1_health, name='v1-health'),

    # OpenAPI Schema / Documentation
    path(
        'schema/',
        get_schema_view(
            title="Social Assistant Platform API",
            description="REST API documentation for parents, specialists, and administrators.",
            version="1.0.0"
        ),
        name='openapi-schema'
    ),

    # Children Endpoints
    path('children/', child_views.child_list_create_view, name='v1-child-list-create'),
    path('children/<int:pk>/', child_views.child_detail_view, name='v1-child-detail'),

    # Activities Catalog Endpoints
    path('activities/', activity_views.activity_list_view, name='v1-activity-list'),
    path('activities/<int:pk>/', activity_views.activity_detail_view, name='v1-activity-detail'),

    # Activity Logs (Assignments & Completions)
    path('activity-logs/', activity_log_views.activity_log_list_create_view, name='v1-activity-log-list-create'),

    # Behavior Logs Endpoints
    path('behavior-logs/', behavior_views.behavior_list_create_view, name='v1-behavior-log-list-create'),

    # Module Foundations (Week 4, 9, 12, 14 Roadmaps)
    path('auth/', placeholder_views.auth_placeholder, name='v1-auth-placeholder'),
    path('users/', placeholder_views.users_placeholder, name='v1-users-placeholder'),
    path('ai/', placeholder_views.ai_placeholder, name='v1-ai-placeholder'),
    path('reports/', placeholder_views.reports_placeholder, name='v1-reports-placeholder'),
    path('community/', placeholder_views.community_placeholder, name='v1-community-placeholder'),
]
