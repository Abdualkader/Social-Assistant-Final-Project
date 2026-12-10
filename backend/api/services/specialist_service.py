"""
Specialist Service Module
Week 13: Dedicated Teacher / Specialist Dashboard & Caseload Management
Business logic for managing specialist caseloads, observation authorizations,
and multi-student developmental monitoring.
"""

from datetime import timedelta
from django.utils import timezone
from django.db.models import Avg, Count, Q
from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError

from core.models import User, Child, SpecialistChildAssignment, ActivityLog, BehaviorLog, Report


class SpecialistService:
    """
    Service layer orchestrating specialist clinical workflows, student caseload tracking,
    and link authorizations.
    """

    @classmethod
    def get_specialist_dashboard_summary(cls, user):
        """
        Compiles high-level clinical summary, active caseload student roster,
        pending authorization requests, and recent behavioral alerts for a specialist.
        """
        if not (user.is_staff or user.role in [User.Role.SPECIALIST, User.Role.ADMINISTRATOR]):
            raise PermissionDenied("Access restricted to authorized clinical specialists and educators.")

        now = timezone.now()
        fourteen_days_ago = now - timedelta(days=14)

        # 1. Fetch Assignments
        if user.is_staff or user.role == User.Role.ADMINISTRATOR:
            assignments = SpecialistChildAssignment.objects.all().select_related('child', 'child__parent', 'specialist')
        else:
            assignments = SpecialistChildAssignment.objects.filter(specialist=user).select_related('child', 'child__parent', 'specialist')

        approved_assignments = [a for a in assignments if a.is_approved]
        pending_assignments = [a for a in assignments if not a.is_approved]

        approved_child_ids = [a.child_id for a in approved_assignments]

        # 2. Build Student Caseload Roster
        student_roster = []
        for a in approved_assignments:
            c = a.child
            p = c.parent

            # Activity stats for this child
            act_logs = ActivityLog.objects.filter(child=c)
            total_act = act_logs.count()
            completed_act = act_logs.filter(completion_status=True).count()
            avg_score = act_logs.filter(completion_status=True, score__isnull=False).aggregate(Avg('score'))['score__avg']

            # Behavior stats for this child
            beh_logs = BehaviorLog.objects.filter(child=c)
            total_beh = beh_logs.count()
            recent_beh = beh_logs.filter(timestamp__gte=fourteen_days_ago).count()
            avg_intensity = beh_logs.aggregate(Avg('intensity'))['intensity__avg']
            high_intensity_count = beh_logs.filter(timestamp__gte=fourteen_days_ago, intensity__gte=4).count()

            # Report count
            reports_count = Report.objects.filter(child=c).count()

            student_roster.append({
                "assignment_id": a.id,
                "child_id": c.id,
                "child_name": c.name,
                "child_age": c.age,
                "date_of_birth": c.date_of_birth.isoformat(),
                "diagnosis_level": c.diagnosis_info,
                "diagnosis_display": c.get_diagnosis_info_display(),
                "developmental_level": c.developmental_level,
                "sensory_notes": c.sensory_notes,
                "parent_name": p.get_full_name() or p.username,
                "parent_email": p.email,
                "parent_phone": p.phone_number or "N/A",
                "granted_at": a.granted_at.isoformat(),
                "metrics": {
                    "activities_total": total_act,
                    "activities_completed": completed_act,
                    "completion_rate": round(completed_act / total_act * 100, 1) if total_act > 0 else 0.0,
                    "average_score": round(float(avg_score), 1) if avg_score is not None else None,
                    "behaviors_total": total_beh,
                    "behaviors_recent_14d": recent_beh,
                    "average_intensity": round(float(avg_intensity), 2) if avg_intensity is not None else None,
                    "high_intensity_alerts_14d": high_intensity_count,
                    "reports_count": reports_count,
                }
            })

        # 3. Pending Link Authorizations
        pending_roster = []
        for a in pending_assignments:
            c = a.child
            p = c.parent
            pending_roster.append({
                "assignment_id": a.id,
                "child_id": c.id,
                "child_name": c.name,
                "child_age": c.age,
                "diagnosis_display": c.get_diagnosis_info_display(),
                "parent_name": p.get_full_name() or p.username,
                "parent_email": p.email,
                "parent_phone": p.phone_number or "N/A",
                "requested_at": a.granted_at.isoformat(),
            })

        # 4. Recent Behavioral Alert Feed (Across all approved children)
        recent_behavior_alerts = []
        if approved_child_ids:
            alerts_qs = BehaviorLog.objects.filter(
                child_id__in=approved_child_ids
            ).select_related('child').order_by('-timestamp')[:8]

            for b in alerts_qs:
                recent_behavior_alerts.append({
                    "id": b.id,
                    "child_id": b.child_id,
                    "child_name": b.child.name,
                    "behavior_type": b.behavior_type,
                    "behavior_type_display": b.get_behavior_type_display(),
                    "observation": b.observation,
                    "intensity": b.intensity,
                    "trigger_description": b.trigger_description or "None noted",
                    "intervention_used": b.intervention_used or "None noted",
                    "timestamp": b.timestamp.isoformat(),
                })

        # 5. Recent Activity Completions Feed
        recent_activity_completions = []
        if approved_child_ids:
            completions_qs = ActivityLog.objects.filter(
                child_id__in=approved_child_ids,
                completion_status=True
            ).select_related('child', 'activity').order_by('-completed_at')[:8]

            for act in completions_qs:
                recent_activity_completions.append({
                    "id": act.id,
                    "child_id": act.child_id,
                    "child_name": act.child.name,
                    "activity_title": act.activity.title,
                    "category": act.activity.get_category_display(),
                    "score": act.score,
                    "notes": act.notes,
                    "completed_at": act.completed_at.isoformat() if act.completed_at else None,
                })

        # 6. Aggregate KPIs
        total_supervised_activities = sum(s["metrics"]["activities_total"] for s in student_roster)
        total_behavior_alerts = sum(s["metrics"]["high_intensity_alerts_14d"] for s in student_roster)

        specialist_metadata = user.profile_metadata or {}

        return {
            "specialist": {
                "id": user.id,
                "name": user.get_full_name() or user.username,
                "email": user.email,
                "role_title": specialist_metadata.get('role_title', 'Behavioral Specialist'),
                "specialization": specialist_metadata.get('specialization', 'ASD Care & Applied Behavior Analysis'),
                "clinic": specialist_metadata.get('clinic', 'Center for Child Development'),
                "license_number": specialist_metadata.get('license_number', 'KSA-SPEC-VERIFIED'),
            },
            "kpis": {
                "active_students_count": len(student_roster),
                "pending_links_count": len(pending_roster),
                "total_supervised_activities": total_supervised_activities,
                "high_intensity_alerts_14d": total_behavior_alerts,
            },
            "caseload_students": student_roster,
            "pending_authorizations": pending_roster,
            "recent_behavior_alerts": recent_behavior_alerts,
            "recent_activity_completions": recent_activity_completions,
            "generated_at": now.isoformat(),
        }

    @classmethod
    def get_specialist_directory(cls):
        """
        Returns all verified specialists available for parental linking.
        """
        return User.objects.filter(
            role=User.Role.SPECIALIST,
            is_active=True
        ).order_by('first_name', 'last_name')

    @classmethod
    def get_user_assignments(cls, user):
        """
        Returns link assignments associated with the requesting user.
        """
        if user.is_staff or user.role == User.Role.ADMINISTRATOR:
            return SpecialistChildAssignment.objects.all().select_related('child', 'child__parent', 'specialist')

        if user.role == User.Role.SPECIALIST:
            return SpecialistChildAssignment.objects.filter(specialist=user).select_related('child', 'child__parent', 'specialist')

        if user.role == User.Role.PARENT:
            return SpecialistChildAssignment.objects.filter(child__parent=user).select_related('child', 'child__parent', 'specialist')

        return SpecialistChildAssignment.objects.none()

    @classmethod
    def request_assignment(cls, user, validated_data):
        """
        Establishes an observation link between child and specialist.
        - If created by PARENT: Automatically approved (parent directly grants access).
        - If created by SPECIALIST: Stored as pending (requires parent approval).
        """
        child_id = validated_data.get('child_id')
        specialist_id = validated_data.get('specialist_id')
        specialist_email = validated_data.get('specialist_email')

        try:
            child = Child.objects.select_related('parent').get(pk=child_id)
        except Child.DoesNotExist:
            raise NotFound(f"Child profile #{child_id} not found.")

        # Resolve specialist
        specialist = None
        if specialist_id:
            try:
                specialist = User.objects.get(pk=specialist_id, role=User.Role.SPECIALIST)
            except User.DoesNotExist:
                raise NotFound(f"Specialist #{specialist_id} not found or is not a specialist.")
        elif specialist_email:
            try:
                specialist = User.objects.get(email__iexact=specialist_email.strip(), role=User.Role.SPECIALIST)
            except User.DoesNotExist:
                raise NotFound(f"Specialist with email '{specialist_email}' not found.")

        # Check existing assignment
        existing = SpecialistChildAssignment.objects.filter(specialist=specialist, child=child).first()
        if existing:
            if existing.is_approved:
                raise ValidationError("This specialist is already authorized to monitor this child.")
            return existing

        # Determine approval status based on author
        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You can only assign specialists to your own registered children.")
            is_approved = True
        elif user.role == User.Role.SPECIALIST:
            if user.id != specialist.id and not user.is_staff:
                raise PermissionDenied("You can only request student assignments for your own account.")
            is_approved = False
        else:
            is_approved = True

        assignment = SpecialistChildAssignment.objects.create(
            specialist=specialist,
            child=child,
            is_approved=is_approved
        )
        return assignment

    @classmethod
    def approve_assignment(cls, user, assignment_id, is_approved=True):
        """
        Parent or Admin approves or rejects a specialist link assignment.
        """
        try:
            assignment = SpecialistChildAssignment.objects.select_related('child', 'child__parent', 'specialist').get(pk=assignment_id)
        except SpecialistChildAssignment.DoesNotExist:
            raise NotFound(f"Specialist assignment #{assignment_id} not found.")

        # Only the child's parent or admin can approve/reject
        if not (user.is_staff or user.role == User.Role.ADMINISTRATOR or assignment.child.parent_id == user.id):
            raise PermissionDenied("Only the child's parent can approve specialist link authorizations.")

        assignment.is_approved = is_approved
        assignment.save(update_fields=['is_approved'])
        return assignment

    @classmethod
    def revoke_assignment(cls, user, assignment_id):
        """
        Unlinks a specialist assignment. Callable by parent, specialist, or admin.
        """
        try:
            assignment = SpecialistChildAssignment.objects.select_related('child', 'child__parent', 'specialist').get(pk=assignment_id)
        except SpecialistChildAssignment.DoesNotExist:
            raise NotFound(f"Specialist assignment #{assignment_id} not found.")

        is_parent = (assignment.child.parent_id == user.id)
        is_specialist = (assignment.specialist_id == user.id)
        is_admin = user.is_staff or (user.role == User.Role.ADMINISTRATOR)

        if not (is_parent or is_specialist or is_admin):
            raise PermissionDenied("You do not have authorization to unlink this specialist assignment.")

        assignment.delete()
        return True
