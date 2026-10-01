"""
Behavior Log Serializers & Validation
"""

from datetime import datetime, timezone
from rest_framework import serializers
from core.models import BehaviorLog, Child


class BehaviorLogSerializer(serializers.ModelSerializer):
    """
    Serializer for recording and inspecting child behavioral observations.
    Enforces intensity rating between 1 and 5 and timestamp checks.
    """
    child_name = serializers.CharField(source='child.name', read_only=True)
    behavior_type_display = serializers.CharField(source='get_behavior_type_display', read_only=True)

    class Meta:
        model = BehaviorLog
        fields = [
            'id',
            'child',
            'child_name',
            'behavior_type',
            'behavior_type_display',
            'observation',
            'event_description',
            'trigger_description',
            'intensity',
            'intervention_used',
            'timestamp',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_intensity(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Behavior intensity must be on a scale from 1 (Mild) to 5 (Severe).")
        return value

    def validate_observation(self, value):
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Observation summary must be at least 3 characters.")
        return trimmed

    def validate_timestamp(self, value):
        now = datetime.now(timezone.utc)
        if value > now:
            raise serializers.ValidationError("Behavior observation timestamp cannot be in the future.")
        return value
