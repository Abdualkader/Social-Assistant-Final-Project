"""
Child Serializers & Validation
"""

from datetime import date
from rest_framework import serializers
from core.models import Child, User


class ChildSerializer(serializers.ModelSerializer):
    """
    Standard serializer for Child profiles.
    Includes field validation for date_of_birth, diagnosis choices, and string lengths.
    """
    parent_email = serializers.EmailField(source='parent.email', read_only=True)
    parent_name = serializers.CharField(source='parent.get_full_name', read_only=True)
    diagnosis_display = serializers.CharField(source='get_diagnosis_info_display', read_only=True)

    class Meta:
        model = Child
        fields = [
            'id',
            'parent',
            'parent_name',
            'parent_email',
            'name',
            'date_of_birth',
            'diagnosis_info',
            'diagnosis_display',
            'developmental_level',
            'sensory_notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_name(self, value):
        trimmed = value.strip()
        if len(trimmed) < 2:
            raise serializers.ValidationError("Child name must be at least 2 characters long.")
        return trimmed

    def validate_date_of_birth(self, value):
        today = date.today()
        if value > today:
            raise serializers.ValidationError("Date of birth cannot be in the future.")
        if value.year < (today.year - 30):
            raise serializers.ValidationError("Please provide a valid pediatric or youth date of birth.")
        return value

    def validate_developmental_level(self, value):
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Developmental level description must be at least 3 characters long.")
        return trimmed


class ChildCreateSerializer(ChildSerializer):
    """
    Creation serializer allowing parent assignment fallback in dev mode before Week 4 auth.
    """
    parent = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Role.PARENT),
        required=False,
        help_text="Parent ID (assigned automatically from authenticated user in Week 4)"
    )
