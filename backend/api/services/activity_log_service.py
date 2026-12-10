"""
Activity Log Service Layer
Week 7: Activity Assignment and Completion Module
Implements business logic for assigning activities to children,
verifying parent/specialist authorization, validating score ranges,
and recording completion history.
"""

from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError

from core.models import ActivityLog, Child, Activity, User, SpecialistChildAssignment


class ActivityLogService:
    """
    Encapsulates all domain operations for Activity Assignments and Completion Logs.
    """

    @classmethod
    def verify_child_access(cls, user, child):
        """
        Enforces strict authorization:
        - PARENT: child.parent_id must equal user.id (prevents IDOR / horizontal privilege escalation).
        - SPECIALIST: Must have an approved SpecialistChildAssignment.
        - ADMINISTRATOR: Has administrative access.
        """
        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You do not have authorization to access activities for another parent's child.")
        elif user.role == User.Role.SPECIALIST:
            is_assigned = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not is_assigned:
                raise PermissionDenied("You are not authorized to access activities for this child.")
        elif user.role != User.Role.ADMINISTRATOR:
            raise PermissionDenied("You do not have permission to perform this action.")

    @classmethod
    def assign_activity(cls, user, child_id, activity_id, notes=None):
        """
        Assigns an activity from the library to an authorized child.
        Creates an ActivityLog with:
        - status = ASSIGNED
        - completed = False
        - score = None
        - assigned_at = now
        """
        if not child_id:
            raise ValidationError({"child_id": "Child ID is required."})
        if not activity_id:
            raise ValidationError({"activity_id": "Activity ID is required."})

        try:
            child = Child.objects.select_related('parent').get(pk=child_id)
        except Child.DoesNotExist:
            raise ValidationError({"child_id": f"Child with ID #{child_id} does not exist."})

        try:
            activity = Activity.objects.get(pk=activity_id)
        except Activity.DoesNotExist:
            raise ValidationError({"activity_id": f"Activity with ID #{activity_id} does not exist."})

        # Strict authorization check
        cls.verify_child_access(user, child)

        activity_log = ActivityLog.objects.create(
            child=child,
            activity=activity,
            assigned_by=user,
            assignment_status=ActivityLog.AssignmentStatus.ASSIGNED,
            completion_status=False,
            score=None,
            notes=notes.strip() if notes else '',
            completed_at=None
        )

        return activity_log

    @classmethod
    def get_child_activity_logs(cls, user, child_id, status_filter=None, completed=None):
        """
        Retrieves all activity logs for a specific child after verifying ownership.
        Supports filtering by status (ASSIGNED, IN_PROGRESS, COMPLETED) or completion boolean.
        """
        child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)
        cls.verify_child_access(user, child)

        queryset = ActivityLog.objects.select_related('child', 'activity', 'assigned_by').filter(child=child)

        if status_filter:
            queryset = queryset.filter(assignment_status__iexact=status_filter.strip())

        if completed is not None:
            if isinstance(completed, str):
                is_completed = completed.lower() in ('true', '1', 'yes')
            else:
                is_completed = bool(completed)
            queryset = queryset.filter(completion_status=is_completed)

        return queryset.order_by('-assigned_at')

    @classmethod
    def get_user_activity_logs(cls, user, child_id=None, activity_id=None, status_filter=None, completed=None):
        """
        Retrieves activity logs across all children the user is authorized to manage.
        """
        queryset = ActivityLog.objects.select_related('child', 'activity', 'assigned_by').all()

        if user.role == User.Role.PARENT:
            queryset = queryset.filter(child__parent=user)
        elif user.role == User.Role.SPECIALIST:
            queryset = queryset.filter(
                child__authorized_specialists__specialist=user,
                child__authorized_specialists__is_approved=True
            ).distinct()

        if child_id:
            queryset = queryset.filter(child_id=child_id)
        if activity_id:
            queryset = queryset.filter(activity_id=activity_id)
        if status_filter:
            queryset = queryset.filter(assignment_status__iexact=status_filter.strip())
        if completed is not None:
            if isinstance(completed, str):
                is_completed = completed.lower() in ('true', '1', 'yes')
            else:
                is_completed = bool(completed)
            queryset = queryset.filter(completion_status=is_completed)

        return queryset.order_by('-assigned_at')

    @classmethod
    def get_activity_log_by_id(cls, user, log_id):
        """
        Retrieves a single ActivityLog record and verifies user access.
        """
        log = get_object_or_404(
            ActivityLog.objects.select_related('child__parent', 'activity', 'assigned_by'),
            pk=log_id
        )
        cls.verify_child_access(user, log.child)
        return log

    @classmethod
    def complete_activity(cls, user, log_id, score=None, notes=None, status_val=None):
        """
        Marks an activity as completed:
        - completion_status = True
        - assignment_status = COMPLETED (or specified)
        - completed_at = current timestamp
        - score = validated 0-100 or None
        """
        log = cls.get_activity_log_by_id(user, log_id)

        # Validate score if provided
        if score is not None:
            try:
                score_int = int(score)
            except (ValueError, TypeError):
                raise ValidationError({"score": "Score must be a valid integer."})

            if score_int < 0 or score_int > 100:
                raise ValidationError({"score": "Score must be between 0 and 100 percent."})
            log.score = score_int
        else:
            log.score = None

        log.completion_status = True
        log.assignment_status = status_val or ActivityLog.AssignmentStatus.COMPLETED
        log.completed_at = timezone.now()

        if notes is not None:
            log.notes = notes.strip()

        log.save()
        return log

    @classmethod
    def update_activity_log(cls, user, log_id, data):
        """
        Generic update for an activity log with authorization & score validation.
        """
        log = cls.get_activity_log_by_id(user, log_id)

        if 'score' in data:
            score = data['score']
            if score is not None and score != '':
                try:
                    score_int = int(score)
                except (ValueError, TypeError):
                    raise ValidationError({"score": "Score must be a valid integer."})
                if score_int < 0 or score_int > 100:
                    raise ValidationError({"score": "Score must be between 0 and 100 percent."})
                log.score = score_int
            else:
                log.score = None

        if 'notes' in data:
            log.notes = str(data['notes']).strip()

        if 'assignment_status' in data:
            status_val = str(data['assignment_status']).upper()
            valid_statuses = [choice[0] for choice in ActivityLog.AssignmentStatus.choices]
            if status_val not in valid_statuses:
                raise ValidationError({
                    "assignment_status": f"Invalid status '{status_val}'. Valid: {', '.join(valid_statuses)}"
                })
            log.assignment_status = status_val

        if 'completion_status' in data:
            completed_val = data['completion_status']
            if isinstance(completed_val, str):
                log.completion_status = completed_val.lower() in ('true', '1', 'yes')
            else:
                log.completion_status = bool(completed_val)

            if log.completion_status and not log.completed_at:
                log.completed_at = timezone.now()
            elif not log.completion_status:
                log.completed_at = None

        log.save()
        return log

    @classmethod
    def delete_activity_log(cls, user, log_id):
        """
        Deletes/cancels an activity log assignment if authorized.
        """
        log = cls.get_activity_log_by_id(user, log_id)
        log.delete()
        return True
