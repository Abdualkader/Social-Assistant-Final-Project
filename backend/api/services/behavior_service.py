"""
Behavior Log Business Service Layer
Week 8: Behavior Logging Module
Encapsulates all domain operations, query filters, and strict Parent Ownership RBAC.
"""

from datetime import datetime
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from core.models import BehaviorLog, User, Child, SpecialistChildAssignment


class BehaviorService:
    """
    Service layer providing business logic for behavioral observation logging.
    Enforces that:
    - Parents can ONLY view, create, edit, and delete behavior records for their own children.
    - Specialists can ONLY view/log for children actively and approved-assigned to them.
    - Administrators retain oversight.
    """

    @classmethod
    def verify_child_access(cls, user, child, allow_specialist=True):
        """
        Enforces strict parent ownership and specialist authorization.
        Raises PermissionDenied (403) on unauthorized cross-parent or unlinked access.
        """
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication required to access behavior logs.")

        if user.role == User.Role.ADMINISTRATOR or user.is_staff or user.is_superuser:
            return True

        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You do not have authorization to access behavior logs for another parent's child.")
            return True

        if user.role == User.Role.SPECIALIST:
            if not allow_specialist:
                raise PermissionDenied("Specialists and teachers are not permitted to perform this operation.")
            is_assigned = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not is_assigned:
                raise PermissionDenied("You are not authorized to access behavior logs for this child.")
            return True

        raise PermissionDenied("You do not have permission to access behavior logs.")

    @classmethod
    def get_child_behavior_logs(cls, user, child_id, intensity=None, min_intensity=None, date=None, date_from=None, date_to=None, behavior_type=None):
        """
        Retrieves all behavior logs for a specific child after verifying ownership.
        Supports simple filtering by:
        - Date: exact date (YYYY-MM-DD) or range (date_from, date_to)
        - Intensity: exact (1-5) or textual scale ('low', 'medium', 'high')
        - Min Intensity: >= threshold
        - Behavior Type: matching classification
        """
        child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)
        cls.verify_child_access(user, child)

        queryset = BehaviorLog.objects.select_related('child').filter(child=child)
        queryset = cls._apply_filters(queryset, intensity=intensity, min_intensity=min_intensity, date=date, date_from=date_from, date_to=date_to, behavior_type=behavior_type)
        return queryset.order_by('-timestamp')

    @classmethod
    def get_behavior_logs(cls, user, child_id=None, intensity=None, min_intensity=None, date=None, date_from=None, date_to=None, behavior_type=None):
        """
        Retrieves behavior observations scoped to user's permissions:
        - Parent: Only logs for their own children
        - Specialist: Only logs for children assigned to them with approval
        - Administrator: All logs
        """
        if not user or not user.is_authenticated:
            return BehaviorLog.objects.none()

        queryset = BehaviorLog.objects.select_related('child')

        if user.role == User.Role.PARENT:
            queryset = queryset.filter(child__parent=user)
        elif user.role == User.Role.SPECIALIST:
            queryset = queryset.filter(
                child__authorized_specialists__specialist=user,
                child__authorized_specialists__is_approved=True
            ).distinct()
        # Administrator sees all

        if child_id:
            try:
                child = Child.objects.select_related('parent').get(pk=child_id)
                cls.verify_child_access(user, child)
                queryset = queryset.filter(child_id=child_id)
            except Child.DoesNotExist:
                return BehaviorLog.objects.none()

        queryset = cls._apply_filters(queryset, intensity=intensity, min_intensity=min_intensity, date=date, date_from=date_from, date_to=date_to, behavior_type=behavior_type)
        return queryset.order_by('-timestamp')

    @classmethod
    def get_behavior_log_by_id(cls, user, log_id):
        """
        Retrieves an individual behavior log and verifies that the requesting user owns or is authorized
        to view the linked child.
        """
        log = get_object_or_404(BehaviorLog.objects.select_related('child', 'child__parent'), pk=log_id)
        cls.verify_child_access(user, log.child)
        return log

    @classmethod
    def create_behavior_log(cls, user, validated_data, child_id=None):
        """
        Creates a behavior observation log after verifying user is authorized for the target child.
        """
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication required to log behavior.")

        if child_id:
            child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)
            cls.verify_child_access(user, child)
            validated_data['child'] = child
        else:
            child = validated_data.get('child')
            if not child:
                raise ValidationError({"child": "Child reference is required."})
            cls.verify_child_access(user, child)

        if 'timestamp' not in validated_data or not validated_data['timestamp']:
            validated_data['timestamp'] = timezone.now()

        # Clean any legacy / unexpected keys
        validated_data.pop('logged_by', None)

        return BehaviorLog.objects.create(**validated_data)

    @classmethod
    def update_behavior_log(cls, user, log_id, validated_data):
        """
        Updates an existing behavior observation log after verifying authorization.
        """
        log = get_object_or_404(BehaviorLog.objects.select_related('child', 'child__parent'), pk=log_id)
        cls.verify_child_access(user, log.child)

        # If child target is being updated, verify authorization for the new child
        if 'child' in validated_data and validated_data['child'] != log.child:
            cls.verify_child_access(user, validated_data['child'])
            log.child = validated_data['child']

        for field in [
            'observation',
            'event_description',
            'trigger_description',
            'intensity',
            'intervention_used',
            'behavior_type',
            'timestamp'
        ]:
            if field in validated_data:
                setattr(log, field, validated_data[field])

        log.save()
        return log

    @classmethod
    def delete_behavior_log(cls, user, log_id):
        """
        Deletes a behavior record if the user is the child's parent or an administrator.
        Specialists are read-and-log only; they cannot delete parent historical records.
        """
        log = get_object_or_404(BehaviorLog.objects.select_related('child', 'child__parent'), pk=log_id)
        cls.verify_child_access(user, log.child, allow_specialist=False)
        log.delete()
        return True

    @classmethod
    def _apply_filters(cls, queryset, intensity=None, min_intensity=None, date=None, date_from=None, date_to=None, behavior_type=None):
        """Helper to apply filtering to behavior querysets."""
        if intensity is not None and intensity != '':
            if isinstance(intensity, str):
                cleaned = intensity.strip().lower()
                if cleaned in ('low', 'mild'):
                    queryset = queryset.filter(intensity__in=[1, 2])
                elif cleaned in ('medium', 'moderate'):
                    queryset = queryset.filter(intensity=3)
                elif cleaned in ('high', 'severe'):
                    queryset = queryset.filter(intensity__in=[4, 5])
                else:
                    try:
                        num = int(cleaned)
                        queryset = queryset.filter(intensity=num)
                    except ValueError:
                        pass
            elif isinstance(intensity, int):
                queryset = queryset.filter(intensity=intensity)

        if min_intensity is not None and min_intensity != '':
            try:
                min_val = int(min_intensity)
                queryset = queryset.filter(intensity__gte=min_val)
            except (ValueError, TypeError):
                pass

        if date:
            try:
                if isinstance(date, str):
                    parsed_date = datetime.strptime(date.strip(), '%Y-%m-%d').date()
                else:
                    parsed_date = date
                queryset = queryset.filter(timestamp__date=parsed_date)
            except ValueError:
                pass

        if date_from:
            try:
                if isinstance(date_from, str):
                    parsed_from = datetime.strptime(date_from.strip(), '%Y-%m-%d').date()
                else:
                    parsed_from = date_from
                queryset = queryset.filter(timestamp__date__gte=parsed_from)
            except ValueError:
                pass

        if date_to:
            try:
                if isinstance(date_to, str):
                    parsed_to = datetime.strptime(date_to.strip(), '%Y-%m-%d').date()
                else:
                    parsed_to = date_to
                queryset = queryset.filter(timestamp__date__lte=parsed_to)
            except ValueError:
                pass

        if behavior_type:
            queryset = queryset.filter(behavior_type__iexact=behavior_type.strip())

        return queryset
