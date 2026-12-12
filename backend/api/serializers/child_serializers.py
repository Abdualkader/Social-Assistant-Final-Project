"""
Child Serializers & Validation
Week 5: Parent & Child Profile Module
"""

from datetime import date
from rest_framework import serializers
from core.models import Child, User


class ChildSerializer(serializers.ModelSerializer):
    """
    Standard serializer for Child profiles.
    Includes comprehensive field validation for date_of_birth, diagnosis choices,
    relationship to parent, and string lengths.
    """
    parent_email = serializers.EmailField(source='parent.email', read_only=True)
    parent_name = serializers.CharField(source='parent.get_full_name', read_only=True)
    diagnosis_display = serializers.CharField(source='get_diagnosis_info_display', read_only=True)
    relationship_display = serializers.CharField(source='get_relationship_display', read_only=True)
    age = serializers.IntegerField(read_only=True)

    class Meta:
        model = Child
        fields = [
            'id',
            'parent',
            'parent_name',
            'parent_email',
            'name',
            'date_of_birth',
            'age',
            'diagnosis_info',
            'diagnosis_display',
            'relationship',
            'relationship_display',
            'developmental_level',
            'sensory_notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'parent', 'created_at', 'updated_at']

    def validate_name(self, value):
        trimmed = value.strip()
        if len(trimmed) < 2:
            raise serializers.ValidationError("Child name must be at least 2 characters long.")
        if len(trimmed) > 150:
            raise serializers.ValidationError("Child name cannot exceed 150 characters.")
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
        if len(trimmed) > 255:
            raise serializers.ValidationError("Developmental level description cannot exceed 255 characters.")
        return trimmed

    def validate_relationship(self, value):
        if not value:
            return Child.RelationshipType.MOTHER
        # Normalize uppercase if necessary
        normalized = value.strip().upper()
        valid_keys = [choice[0] for choice in Child.RelationshipType.choices]
        if normalized in valid_keys:
            return normalized
        # Also check display values like 'Mother', 'Father'
        for key, display in Child.RelationshipType.choices:
            if value.strip().lower() == display.lower():
                return key
        return value

    def validate_sensory_notes(self, value):
        if value and len(value.strip()) > 2000:
            raise serializers.ValidationError("Sensory notes cannot exceed 2000 characters.")
        return value.strip() if value else ""


class ChildCreateSerializer(ChildSerializer):
    """
    Creation serializer allowing parent assignment fallback in dev mode.
    Under authenticated requests, parent is strictly assigned in ChildService.
    """
    parent = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Role.PARENT),
        required=False,
        allow_null=True,
        help_text="Parent ID (assigned automatically from authenticated user)"
    )

    class Meta(ChildSerializer.Meta):
        validators = []  # Bypass serializer UniqueTogetherValidator since parent is injected by ChildService

