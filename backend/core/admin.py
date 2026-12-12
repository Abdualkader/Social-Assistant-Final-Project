"""
Django Admin Registration for Social Assistant Platform Entities.
Week 2: Database Design and Implementation.
"""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User,
    Child,
    SpecialistChildAssignment,
    Activity,
    ActivityLog,
    BehaviorLog,
    AIInteraction,
    Report,
    CommunityPost,
    CommunityComment,
    LoginLog
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'username', 'first_name', 'last_name', 'role', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_active')
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('first_name', 'last_name', 'phone_number')}),
        ('Role & Access', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Metadata', {'fields': ('profile_metadata',)}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    ordering = ('email',)


@admin.register(Child)
class ChildAdmin(admin.ModelAdmin):
    list_display = ('name', 'parent', 'relationship', 'date_of_birth', 'diagnosis_info', 'created_at')
    list_filter = ('relationship', 'diagnosis_info', 'created_at')
    search_fields = ('name', 'parent__email', 'parent__first_name', 'parent__last_name')


@admin.register(SpecialistChildAssignment)
class SpecialistChildAssignmentAdmin(admin.ModelAdmin):
    list_display = ('specialist', 'child', 'is_approved', 'granted_at')
    list_filter = ('is_approved',)
    search_fields = ('specialist__email', 'child__name')


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'difficulty', 'created_at')
    list_filter = ('category', 'difficulty')
    search_fields = ('title', 'description', 'learning_objectives')


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ('child', 'activity', 'assignment_status', 'completion_status', 'score', 'completed_at')
    list_filter = ('assignment_status', 'completion_status')
    search_fields = ('child__name', 'activity__title')


@admin.register(BehaviorLog)
class BehaviorLogAdmin(admin.ModelAdmin):
    list_display = ('child', 'behavior_type', 'intensity', 'timestamp')
    list_filter = ('behavior_type', 'intensity')
    search_fields = ('child__name', 'observation', 'event_description')


@admin.register(AIInteraction)
class AIInteractionAdmin(admin.ModelAdmin):
    list_display = ('parent', 'child', 'timestamp')
    search_fields = ('parent__email', 'child__name', 'parent_query')


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ('child', 'reporting_period', 'generated_at')
    search_fields = ('child__name', 'reporting_period')


@admin.register(CommunityPost)
class CommunityPostAdmin(admin.ModelAdmin):
    list_display = ('title', 'author', 'category', 'moderation_status', 'created_at')
    list_filter = ('moderation_status', 'category')
    search_fields = ('title', 'content', 'author__email')


@admin.register(CommunityComment)
class CommunityCommentAdmin(admin.ModelAdmin):
    list_display = ('author', 'post', 'created_at')
    search_fields = ('content', 'author__email', 'post__title')


@admin.register(LoginLog)
class LoginLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'ip_address', 'status', 'login_timestamp')
    list_filter = ('status', 'login_timestamp')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'ip_address')
    readonly_fields = ('user', 'ip_address', 'user_agent', 'status', 'login_timestamp')

