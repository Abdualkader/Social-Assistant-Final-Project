"""
Behavior Log Serializers & Validation
Week 8: Behavior Logging Module
Enforces input validation, controlled intensity scale (Low, Medium, High / 1-5),
text length boundaries, and future timestamp restrictions.
"""

from datetime import datetime, timedelta, timezone as dt_timezone
from django.utils import timezone
from rest_framework import serializers
from core.models import BehaviorLog, Child


class IntensityField(serializers.Field):
    """
    Accepts both numeric ratings (1-5) and controlled textual scales:
    - 'Low' / 'low' -> 1
    - 'Medium' / 'medium' -> 3
    - 'High' / 'high' -> 5
    Outputs the integer value (1-5).
    """
    def to_internal_value(self, data):
        if data is None or data == '':
            raise serializers.ValidationError("Intensity rating is required.")

        # String representation handling
        if isinstance(data, str):
            cleaned = data.strip().lower()
            mapping = {
                'low': 1,
                'mild': 1,
                'medium': 3,
                'moderate': 3,
                'high': 5,
                'severe': 5,
            }
            if cleaned in mapping:
                return mapping[cleaned]
            try:
                numeric_val = int(cleaned)
                if 1 <= numeric_val <= 5:
                    return numeric_val
            except ValueError:
                pass
            raise serializers.ValidationError(
                "Invalid intensity. Please choose Low, Medium, High, or a rating from 1 to 5."
            )

        if isinstance(data, (int, float)):
            int_val = int(data)
            if 1 <= int_val <= 5:
                return int_val
            raise serializers.ValidationError("Intensity rating must be between 1 and 5.")

        raise serializers.ValidationError("Intensity must be a valid integer (1-5) or text scale (Low, Medium, High).")

    def to_representation(self, value):
        return value


class BehaviorLogSerializer(serializers.ModelSerializer):
    """
    Serializer for recording and inspecting child behavioral observations.
    Supports controlled intensity (Low, Medium, High or 1-5), optional child injection,
    and formatted display properties.
    """
    child = serializers.PrimaryKeyRelatedField(
        queryset=Child.objects.all(),
        required=False,
        allow_null=True,
        help_text="Child reference ID (injected from URL when nested)"
    )
    child_id = serializers.IntegerField(source='child.id', read_only=True)
    child_name = serializers.CharField(source='child.name', read_only=True)
    behavior_type = serializers.CharField(
        required=False,
        default=BehaviorLog.BehaviorType.OTHER
    )
    behavior_type_display = serializers.CharField(source='get_behavior_type_display', read_only=True)
    intensity = IntensityField(help_text="Intensity rating: Low (1), Medium (3), High (5) or integer 1-5")
    intensity_display = serializers.SerializerMethodField()
    intensity_level = serializers.SerializerMethodField()
    observation = serializers.CharField(max_length=255, required=True)
    event_description = serializers.CharField(required=True, allow_blank=False)
    trigger_description = serializers.CharField(required=False, allow_blank=True, default='')
    intervention_used = serializers.CharField(required=False, allow_blank=True, default='')
    timestamp = serializers.DateTimeField(required=False, default=timezone.now)

    class Meta:
        model = BehaviorLog
        fields = [
            'id',
            'child',
            'child_id',
            'child_name',
            'behavior_type',
            'behavior_type_display',
            'observation',
            'event_description',
            'trigger_description',
            'intensity',
            'intensity_display',
            'intensity_level',
            'intervention_used',
            'timestamp',
            'created_at',
        ]
        read_only_fields = ['id', 'child_id', 'child_name', 'created_at']

    def get_intensity_display(self, obj):
        mapping = {
            1: "Low",
            2: "Low-Medium",
            3: "Medium",
            4: "Medium-High",
            5: "High"
        }
        return mapping.get(obj.intensity, f"Level {obj.intensity}")

    def get_intensity_level(self, obj):
        if obj.intensity <= 2:
            return "Low"
        elif obj.intensity == 3:
            return "Medium"
        return "High"

    def validate_observation(self, value):
        if not value:
            raise serializers.ValidationError("Observation summary is required.")
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Observation summary must be at least 3 characters.")
        if len(trimmed) > 255:
            raise serializers.ValidationError("Observation summary cannot exceed 255 characters.")
        return trimmed

    def validate_event_description(self, value):
        if not value:
            raise serializers.ValidationError("Event description is required.")
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Event description must be at least 3 characters.")
        if len(trimmed) > 5000:
            raise serializers.ValidationError("Event description cannot exceed 5000 characters.")
        return trimmed

    def validate_trigger_description(self, value):
        if value and len(value.strip()) > 2000:
            raise serializers.ValidationError("Trigger description cannot exceed 2000 characters.")
        return value.strip() if value else ''

    def validate_intervention_used(self, value):
        if value and len(value.strip()) > 2000:
            raise serializers.ValidationError("Intervention notes cannot exceed 2000 characters.")
        return value.strip() if value else ''

    def validate_timestamp(self, value):
        if not value:
            return timezone.now()
        # Allow up to 5 minutes tolerance for client-server clock skew
        max_allowed = timezone.now() + timedelta(minutes=5)
        if value > max_allowed:
            raise serializers.ValidationError("Behavior observation timestamp cannot be in the future.")
        return value
