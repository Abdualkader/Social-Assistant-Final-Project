"""
Behavior Log Business Service Layer
Enforces RBAC scoping and validation on behavioral observations.
"""

from rest_framework.exceptions import PermissionDenied
from core.models import BehaviorLog, User, Child, SpecialistChildAssignment


class BehaviorService:
    @staticmethod
    def get_behavior_logs(user, child_id=None, min_intensity=None, behavior_type=None):
        """
        Retrieves behavior observations scoped to user's permissions:
        - Parent: Only logs for their own children
        - Specialist: Only logs for children assigned to them with approval
        - Administrator: All logs
        """
        if not user or not user.is_authenticated:
            return BehaviorLog.objects.none()

        queryset = BehaviorLog.objects.select_related('child', 'logged_by').all()

        if user.role == User.Role.PARENT:
            queryset = queryset.filter(child__parent=user)
        elif user.role == User.Role.SPECIALIST:
            queryset = queryset.filter(
                child__authorized_specialists__specialist=user,
                child__authorized_specialists__is_approved=True
            ).distinct()
        # Administrator sees all

        if child_id:
            queryset = queryset.filter(child_id=child_id)
        if min_intensity:
            queryset = queryset.filter(intensity__gte=min_intensity)
        if behavior_type:
            queryset = queryset.filter(behavior_type__iexact=behavior_type)

        return queryset

    @staticmethod
    def create_behavior_log(validated_data, user):
        """
        Creates a behavior observation log after verifying user is authorized for the target child.
        Automatically records logged_by = user.
        """
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication required to log behavior.")

        child = validated_data.get('child')
        if not child:
            raise ValueError("Child reference is required.")

        # Check authorization to log for this child
        if user.role == User.Role.PARENT and child.parent_id != user.id:
            raise PermissionDenied("You do not have permission to log behaviors for another parent's child.")

        if user.role == User.Role.SPECIALIST:
            is_assigned = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not is_assigned:
                raise PermissionDenied("You are not assigned or authorized to log behaviors for this child.")

        validated_data['logged_by'] = user
        return BehaviorLog.objects.create(**validated_data)
