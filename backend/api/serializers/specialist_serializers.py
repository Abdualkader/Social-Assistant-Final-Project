"""
Specialist Serializers Module
Week 13: Dedicated Teacher / Specialist Dashboard & Caseload Management
Serializers for specialist profiles, child assignments, and caseload summaries.
"""

from rest_framework import serializers
from core.models import User, Child, SpecialistChildAssignment


class SpecialistDirectorySerializer(serializers.ModelSerializer):
    """
    Public directory serializer for verified teachers and clinical specialists.
    """
    full_name = serializers.SerializerMethodField()
    specialization = serializers.SerializerMethodField()
    clinic = serializers.SerializerMethodField()
    role_title = serializers.SerializerMethodField()
    license_number = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'full_name',
            'email',
            'phone_number',
            'role',
            'specialization',
            'clinic',
            'role_title',
            'license_number',
            'created_at',
        ]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_specialization(self, obj):
        meta = obj.profile_metadata or {}
        return meta.get('specialization', 'Behavioral & Developmental Therapy')

    def get_clinic(self, obj):
        meta = obj.profile_metadata or {}
        return meta.get('clinic', 'Autism Care Center')

    def get_role_title(self, obj):
        meta = obj.profile_metadata or {}
        return meta.get('role_title', obj.get_role_display())

    def get_license_number(self, obj):
        meta = obj.profile_metadata or {}
        return meta.get('license_number', 'Verified Professional')


class SpecialistAssignmentSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for link assignments between a child and a specialist.
    """
    specialist_name = serializers.SerializerMethodField()
    specialist_email = serializers.CharField(source='specialist.email', read_only=True)
    specialist_clinic = serializers.SerializerMethodField()
    child_name = serializers.CharField(source='child.name', read_only=True)
    child_age = serializers.IntegerField(source='child.age', read_only=True)
    child_diagnosis = serializers.CharField(source='child.get_diagnosis_info_display', read_only=True)
    parent_name = serializers.SerializerMethodField()
    parent_email = serializers.CharField(source='child.parent.email', read_only=True)
    parent_phone = serializers.CharField(source='child.parent.phone_number', read_only=True)

    class Meta:
        model = SpecialistChildAssignment
        fields = [
            'id',
            'specialist',
            'specialist_name',
            'specialist_email',
            'specialist_clinic',
            'child',
            'child_name',
            'child_age',
            'child_diagnosis',
            'parent_name',
            'parent_email',
            'parent_phone',
            'is_approved',
            'granted_at',
        ]
        read_only_fields = ['id', 'granted_at']

    def get_specialist_name(self, obj):
        return obj.specialist.get_full_name() or obj.specialist.username

    def get_specialist_clinic(self, obj):
        meta = obj.specialist.profile_metadata or {}
        return meta.get('clinic', 'Clinical Practice')

    def get_parent_name(self, obj):
        parent = obj.child.parent
        return parent.get_full_name() or parent.username


class CreateAssignmentRequestSerializer(serializers.Serializer):
    """
    Request payload to establish a specialist-child observation link.
    """
    child_id = serializers.IntegerField(required=True, min_value=1)
    specialist_id = serializers.IntegerField(required=False, min_value=1)
    specialist_email = serializers.EmailField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")

    def validate(self, attrs):
        if not attrs.get('specialist_id') and not attrs.get('specialist_email'):
            raise serializers.ValidationError("Either specialist_id or specialist_email must be provided.")
        return attrs


class UpdateAssignmentApprovalSerializer(serializers.Serializer):
    """
    Parent approval or rejection of a specialist link request.
    """
    is_approved = serializers.BooleanField(required=True)
