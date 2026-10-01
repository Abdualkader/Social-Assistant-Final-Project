"""
Activity Log Serializers & Validation
"""

from rest_framework import serializers
from core.models import ActivityLog


class ActivityLogSerializer(serializers.ModelSerializer):
    """
    Serializer for Child Activity assignment and completion logs.
    """
    child_name = serializers.CharField(source='child.name', read_only=True)
    activity_title = serializers.CharField(source='activity.title', read_only=True)
    activity_category = serializers.CharField(source='activity.category', read_only=True)
    assigned_by_name = serializers.CharField(source='assigned_by.get_full_name', read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            'id',
            'child',
            'child_name',
            'activity',
            'activity_title',
            'activity_category',
            'assigned_by',
            'assigned_by_name',
            'assignment_status',
            'completion_status',
            'score',
            'notes',
            'assigned_at',
            'completed_at',
        ]
        read_only_fields = ['id', 'assigned_at']

    def validate_score(self, value):
        if value is not None and (value < 0 or value > 100):
            raise serializers.ValidationError("Score must be between 0 and 100 percent.")
        return value
