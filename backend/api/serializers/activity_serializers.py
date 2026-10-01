"""
Activity Serializers & Validation
"""

from rest_framework import serializers
from core.models import Activity


class ActivitySerializer(serializers.ModelSerializer):
    """
    Serializer for the Activity catalog.
    """
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    difficulty_display = serializers.CharField(source='get_difficulty_display', read_only=True)

    class Meta:
        model = Activity
        fields = [
            'id',
            'title',
            'category',
            'category_display',
            'difficulty',
            'difficulty_display',
            'description',
            'learning_objectives',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_title(self, value):
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Activity title must be at least 3 characters long.")
        return trimmed

    def validate_description(self, value):
        trimmed = value.strip()
        if len(trimmed) < 10:
            raise serializers.ValidationError("Activity description must provide adequate instructions (at least 10 characters).")
        return trimmed

    def validate_learning_objectives(self, value):
        trimmed = value.strip()
        if len(trimmed) < 5:
            raise serializers.ValidationError("Learning objectives must be at least 5 characters.")
        return trimmed
