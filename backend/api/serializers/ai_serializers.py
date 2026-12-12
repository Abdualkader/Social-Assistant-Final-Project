"""
AI Assistant Serializers & Validation
Week 9: AI Assistant and Generative AI Integration
Validates parent chat requests, formats AI interaction history, and attaches disclaimers.
"""

from rest_framework import serializers
from django.conf import settings
from core.models import AIInteraction, Child


class AIChatRequestSerializer(serializers.Serializer):
    """
    Validates incoming chat queries submitted by parents.
    Enforces child reference, message existence, and string length boundaries.
    """
    child_id = serializers.IntegerField(
        required=True,
        help_text="Database ID of the child whose developmental context will inform the guidance"
    )
    message = serializers.CharField(
        required=True,
        min_length=3,
        max_length=2000,
        help_text="Question, routine dilemma, or behavioral observation submitted by the parent"
    )

    def validate_child_id(self, value):
        if value <= 0:
            raise serializers.ValidationError("A valid positive child ID is required.")
        return value

    def validate_message(self, value):
        if not value:
            raise serializers.ValidationError("Chat message cannot be empty.")
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise serializers.ValidationError("Question must be at least 3 characters long.")
        if len(trimmed) > 2000:
            raise serializers.ValidationError("Question cannot exceed 2000 characters.")
        return trimmed


class AIInteractionSerializer(serializers.ModelSerializer):
    """
    Serializes stored AI consultations for audit trails and parental review.
    Excludes technical secrets and includes prominent medical disclaimers.
    """
    child_id = serializers.IntegerField(source='child.id', read_only=True, allow_null=True)
    child_name = serializers.CharField(source='child.name', read_only=True, default='')
    disclaimer = serializers.SerializerMethodField()

    class Meta:
        model = AIInteraction
        fields = [
            'id',
            'child_id',
            'child_name',
            'parent_query',
            'ai_response',
            'child_context_snapshot',
            'disclaimer',
            'timestamp',
        ]
        read_only_fields = fields

    def get_disclaimer(self, obj):
        return getattr(
            settings,
            'AI_MEDICAL_DISCLAIMER',
            "Disclaimer: This advice is for informational and educational support only and is "
            "not a substitute for professional medical, behavioral, or psychological diagnosis or treatment."
        )

