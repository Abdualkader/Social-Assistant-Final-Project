"""
API v1 URL Configuration
Maps all versioned endpoints for Social Assistant Platform API v1.
"""

from django.urls import path
from rest_framework.schemas import get_schema_view
from api.views import (
    child_views,
    activity_views,
    behavior_views,
    activity_log_views,
    placeholder_views,
    auth_views,
    ai_views,
    analytics_views,
    report_views,
    specialist_views,
    community_views,
)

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

    # Authentication & User Profile Endpoints (Week 4 & Week 5)
    path('auth/register/', auth_views.RegisterView.as_view(), name='v1-auth-register'),
    path('auth/login/', auth_views.LoginView.as_view(), name='v1-auth-login'),
    path('auth/me/', auth_views.CurrentUserProfileView.as_view(), name='v1-auth-me'),
    path('auth/me', auth_views.CurrentUserProfileView.as_view(), name='v1-auth-me-noslash'),
    path('auth/logout/', auth_views.LogoutView.as_view(), name='v1-auth-logout'),
    path('profile/', auth_views.CurrentUserProfileView.as_view(), name='v1-profile'),
    path('profile', auth_views.CurrentUserProfileView.as_view(), name='v1-profile-noslash'),

    # Children Endpoints (Protected by RBAC - Week 5, 7, 8)
    path('children/', child_views.child_list_create_view, name='v1-child-list-create'),
    path('children', child_views.child_list_create_view, name='v1-child-list-create-noslash'),
    path('children/<int:pk>/', child_views.child_detail_view, name='v1-child-detail'),
    path('children/<int:pk>', child_views.child_detail_view, name='v1-child-detail-noslash'),
    path('children/<int:child_id>/activities/', activity_log_views.child_activities_list_view, name='v1-child-activities-list'),
    path('children/<int:child_id>/activities', activity_log_views.child_activities_list_view, name='v1-child-activities-list-noslash'),
    path('children/<int:child_id>/behavior-logs/', behavior_views.child_behavior_list_create_view, name='v1-child-behavior-list-create'),
    path('children/<int:child_id>/behavior-logs', behavior_views.child_behavior_list_create_view, name='v1-child-behavior-list-create-noslash'),

    # Activities Catalog Endpoints (Week 6 - Activity Library)
    path('activities/', activity_views.activity_list_view, name='v1-activity-list'),
    path('activities', activity_views.activity_list_view, name='v1-activity-list-noslash'),
    path('activities/categories/', activity_views.activity_categories_view, name='v1-activity-categories'),
    path('activities/categories', activity_views.activity_categories_view, name='v1-activity-categories-noslash'),
    path('activities/<int:pk>/', activity_views.activity_detail_view, name='v1-activity-detail'),
    path('activities/<int:pk>', activity_views.activity_detail_view, name='v1-activity-detail-noslash'),

    # Activity Logs (Week 7: Assignments & Completions - Protected by RBAC)
    path('activity-logs/', activity_log_views.activity_log_list_create_view, name='v1-activity-log-list-create'),
    path('activity-logs', activity_log_views.activity_log_list_create_view, name='v1-activity-log-list-create-noslash'),
    path('activity-logs/<int:pk>/', activity_log_views.activity_log_detail_view, name='v1-activity-log-detail'),
    path('activity-logs/<int:pk>', activity_log_views.activity_log_detail_view, name='v1-activity-log-detail-noslash'),

    # Behavior Logs Endpoints (Week 8: Behavior Logging Module - Protected by RBAC)
    path('behavior-logs/', behavior_views.behavior_list_create_view, name='v1-behavior-log-list-create'),
    path('behavior-logs', behavior_views.behavior_list_create_view, name='v1-behavior-log-list-create-noslash'),
    path('behavior-logs/<int:pk>/', behavior_views.behavior_detail_view, name='v1-behavior-log-detail'),
    path('behavior-logs/<int:pk>', behavior_views.behavior_detail_view, name='v1-behavior-log-detail-noslash'),

    # AI Assistant Guidance (Week 9: Generative AI Integration - Protected by RBAC)
    path('ai/', ai_views.ai_index_view, name='v1-ai-index'),
    path('ai', ai_views.ai_index_view, name='v1-ai-index-noslash'),
    path('ai/chat/', ai_views.ai_chat_view, name='v1-ai-chat'),
    path('ai/chat', ai_views.ai_chat_view, name='v1-ai-chat-noslash'),
    path('ai/history/', ai_views.ai_history_view, name='v1-ai-history'),
    path('ai/history', ai_views.ai_history_view, name='v1-ai-history-noslash'),

    # Progress Analytics Endpoints (Week 11: Progress Analytics & Metric Calculations)
    path('children/<int:child_id>/analytics/', analytics_views.child_analytics_view, name='v1-child-analytics'),
    path('children/<int:child_id>/analytics', analytics_views.child_analytics_view, name='v1-child-analytics-noslash'),
    path('analytics/summary/', analytics_views.analytics_summary_view, name='v1-analytics-summary'),
    path('analytics/summary', analytics_views.analytics_summary_view, name='v1-analytics-summary-noslash'),

    # Progress Reports Endpoints (Week 12: Automated Progress Reports)
    path('children/<int:child_id>/reports/', report_views.child_reports_list_create_view, name='v1-child-reports-list-create'),
    path('children/<int:child_id>/reports', report_views.child_reports_list_create_view, name='v1-child-reports-list-create-noslash'),
    path('reports/', report_views.reports_list_create_view, name='v1-reports-list-create'),
    path('reports', report_views.reports_list_create_view, name='v1-reports-list-create-noslash'),
    path('reports/<int:pk>/', report_views.report_detail_view, name='v1-report-detail'),
    path('reports/<int:pk>', report_views.report_detail_view, name='v1-report-detail-noslash'),

    # Specialist & Teacher Dashboard (Week 13: Caseload Management & Authorizations)
    path('specialist/dashboard/', specialist_views.specialist_dashboard_view, name='v1-specialist-dashboard'),
    path('specialist/dashboard', specialist_views.specialist_dashboard_view, name='v1-specialist-dashboard-noslash'),
    path('specialists/', specialist_views.specialist_directory_view, name='v1-specialists-directory'),
    path('specialists', specialist_views.specialist_directory_view, name='v1-specialists-directory-noslash'),
    path('specialist/assignments/', specialist_views.specialist_assignment_list_create_view, name='v1-specialist-assignments'),
    path('specialist/assignments', specialist_views.specialist_assignment_list_create_view, name='v1-specialist-assignments-noslash'),
    path('specialist/assignments/<int:pk>/approve/', specialist_views.specialist_assignment_approve_view, name='v1-specialist-assignment-approve'),
    path('specialist/assignments/<int:pk>/approve', specialist_views.specialist_assignment_approve_view, name='v1-specialist-assignment-approve-noslash'),
    path('specialist/assignments/<int:pk>/', specialist_views.specialist_assignment_detail_view, name='v1-specialist-assignment-detail'),
    path('specialist/assignments/<int:pk>', specialist_views.specialist_assignment_detail_view, name='v1-specialist-assignment-detail-noslash'),

    # Community Forum & Peer Support (Week 14)
    path('community/', community_views.community_posts_list_create_view, name='v1-community-posts-list-create-root'),
    path('community/posts/', community_views.community_posts_list_create_view, name='v1-community-posts-list-create'),
    path('community/posts', community_views.community_posts_list_create_view, name='v1-community-posts-list-create-noslash'),
    path('community/posts/<int:pk>/', community_views.community_post_detail_view, name='v1-community-post-detail'),
    path('community/posts/<int:pk>', community_views.community_post_detail_view, name='v1-community-post-detail-noslash'),
    path('community/posts/<int:pk>/moderate/', community_views.community_moderate_post_view, name='v1-community-post-moderate'),
    path('community/posts/<int:pk>/moderate', community_views.community_moderate_post_view, name='v1-community-post-moderate-noslash'),
    path('community/posts/<int:post_id>/comments/', community_views.community_post_comments_list_create_view, name='v1-community-comments-list-create'),
    path('community/posts/<int:post_id>/comments', community_views.community_post_comments_list_create_view, name='v1-community-comments-list-create-noslash'),
    path('community/comments/<int:pk>/', community_views.community_comment_detail_view, name='v1-community-comment-detail'),
    path('community/comments/<int:pk>', community_views.community_comment_detail_view, name='v1-community-comment-detail-noslash'),
    path('community/categories/', community_views.community_categories_view, name='v1-community-categories'),
    path('community/categories', community_views.community_categories_view, name='v1-community-categories-noslash'),

    # Module Foundations (Week 15 Roadmaps)
    path('users/', placeholder_views.users_placeholder, name='v1-users-placeholder'),
]
