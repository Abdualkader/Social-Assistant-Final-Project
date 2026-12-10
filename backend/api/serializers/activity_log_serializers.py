"""
Activity Log Serializers & Input Validation
Week 7: Activity Assignment and Completion Module
"""

from rest_framework import serializers
from core.models import ActivityLog, Child, Activity
from api.services.activity_service import ActivityService


class ActivityLogSerializer(serializers.ModelSerializer):
    """
    Complete representation of a Child Activity assignment and completion record.
    """
    child_name = serializers.CharField(source='child.name', read_only=True)
    activity_title = serializers.CharField(source='activity.title', read_only=True)
    activity_category = serializers.CharField(source='activity.category', read_only=True)
    activity_category_ar = serializers.SerializerMethodField()
    activity_difficulty = serializers.CharField(source='activity.difficulty', read_only=True)
    activity_difficulty_ar = serializers.SerializerMethodField()
    activity_icon = serializers.SerializerMethodField()
    assigned_by_name = serializers.CharField(source='assigned_by.get_full_name', read_only=True)
    assignment_status_display = serializers.CharField(source='get_assignment_status_display', read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            'id',
            'child',
            'child_name',
            'activity',
            'activity_title',
            'activity_category',
            'activity_category_ar',
            'activity_difficulty',
            'activity_difficulty_ar',
            'activity_icon',
            'assigned_by',
            'assigned_by_name',
            'assignment_status',
            'assignment_status_display',
            'completion_status',
            'score',
            'notes',
            'assigned_at',
            'completed_at',
        ]
        read_only_fields = ['id', 'assigned_at']

    def get_activity_category_ar(self, obj):
        meta = ActivityService.CATEGORY_TRANSLATIONS.get(obj.activity.category, {})
        return meta.get('ar', obj.activity.get_category_display())

    def get_activity_difficulty_ar(self, obj):
        meta = ActivityService.DIFFICULTY_TRANSLATIONS.get(obj.activity.difficulty, {})
        return meta.get('ar', obj.activity.get_difficulty_display())

    def get_activity_icon(self, obj):
        meta = ActivityService.CATEGORY_TRANSLATIONS.get(obj.activity.category, {})
        return meta.get('icon', '🧩')

    def validate_score(self, value):
        if value is not None and (value < 0 or value > 100):
            raise serializers.ValidationError("Score must be an integer between 0 and 100 percent.")
        return value


class ActivityAssignmentCreateSerializer(serializers.Serializer):
    """
    Validates payload when assigning an activity to a child.
    """
    child_id = serializers.IntegerField(required=True)
    activity_id = serializers.IntegerField(required=True)
    notes = serializers.CharField(required=False, allow_blank=True, default='')


class ActivityCompletionSerializer(serializers.Serializer):
    """
    Validates payload when marking an assigned activity as completed.
    """
    score = serializers.IntegerField(required=False, allow_null=True, min_value=0, max_value=100)
    notes = serializers.CharField(required=False, allow_blank=True)
    assignment_status = serializers.ChoiceField(
        choices=ActivityLog.AssignmentStatus.choices,
        default=ActivityLog.AssignmentStatus.COMPLETED
    )
