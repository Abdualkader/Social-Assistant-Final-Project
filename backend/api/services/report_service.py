"""
Report Service Module
Week 12: Automated Progress Report Generation
Generates structured, clinical-grade progress reports combining developmental activity metrics,
behavioral trends, and caregiver/specialist qualitative observations.
"""

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, NotFound

from core.models import Child, Report, SpecialistChildAssignment, User
from api.services.analytics_service import AnalyticsService


class ReportService:
    """
    Business logic for managing and synthesizing periodic child progress reports.
    """

    @staticmethod
    def verify_child_access(user, child):
        """
        Enforce strict authorization:
        - Parents can only access their own registered children.
        - Specialists can only access children with an approved assignment.
        - Staff / Admins have platform-wide access.
        """
        if user.is_staff or user.role == User.Role.ADMINISTRATOR:
            return True

        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You do not have authorization to access reports for this child.")
            return True

        if user.role == User.Role.SPECIALIST:
            is_assigned = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not is_assigned:
                raise PermissionDenied("You do not have authorized specialist access for this child.")
            return True

        raise PermissionDenied("Unauthorized user role.")

    @classmethod
    def get_child_reports(cls, user, child_id):
        """
        Returns all progress reports for a specific child.
        """
        try:
            child = Child.objects.get(pk=child_id)
        except Child.DoesNotExist:
            raise NotFound(f"Child profile with ID #{child_id} not found.")

        cls.verify_child_access(user, child)
        return Report.objects.filter(child=child).select_related('child', 'child__parent').order_by('-generated_at')

    @classmethod
    def get_all_reports(cls, user):
        """
        Returns all reports accessible to the requesting user based on role.
        """
        if user.is_staff or user.role == User.Role.ADMINISTRATOR:
            return Report.objects.all().select_related('child', 'child__parent').order_by('-generated_at')

        if user.role == User.Role.PARENT:
            return Report.objects.filter(child__parent=user).select_related('child', 'child__parent').order_by('-generated_at')

        if user.role == User.Role.SPECIALIST:
            assigned_child_ids = SpecialistChildAssignment.objects.filter(
                specialist=user,
                is_approved=True
            ).values_list('child_id', flat=True)
            return Report.objects.filter(child_id__in=assigned_child_ids).select_related('child', 'child__parent').order_by('-generated_at')

        return Report.objects.none()

    @classmethod
    def get_report_by_id(cls, user, report_id):
        """
        Retrieves a single progress report by ID with ownership verification.
        """
        try:
            report = Report.objects.select_related('child', 'child__parent').get(pk=report_id)
        except Report.DoesNotExist:
            raise NotFound(f"Progress report with ID #{report_id} not found.")

        cls.verify_child_access(user, report.child)
        return report

    @classmethod
    def generate_report(cls, user, child_id, reporting_period, qualitative_notes="", days=30):
        """
        Synthesizes analytics metrics and generates a rich narrative progress report.
        Persists into core_report.
        """
        try:
            child = Child.objects.select_related('parent').get(pk=child_id)
        except Child.DoesNotExist:
            raise NotFound(f"Child profile with ID #{child_id} not found.")

        cls.verify_child_access(user, child)

        # 1. Fetch structured analytics metrics
        analytics = AnalyticsService.get_child_analytics(user, child_id, days=days)

        # 2. Synthesize Narrative Report Content
        report_content = cls._generate_narrative_content(child, reporting_period, analytics, qualitative_notes, user)

        # 3. Store snapshot of summary metrics
        summary_metrics = {
            "timeframe_days": days,
            "activities": analytics["activities_summary"],
            "behaviors": analytics["behaviors_summary"],
            "developmental_trend": analytics["developmental_trend"],
            "generated_by": {
                "id": user.id,
                "name": user.get_full_name() or user.username,
                "role": user.role,
            }
        }

        # 4. Save to Database
        report = Report.objects.create(
            child=child,
            reporting_period=reporting_period.strip(),
            report_content=report_content,
            summary_metrics=summary_metrics,
        )

        return report

    @classmethod
    def delete_report(cls, user, report_id):
        """
        Deletes a report. Parents and Admins only.
        """
        report = cls.get_report_by_id(user, report_id)

        if user.role == User.Role.SPECIALIST and not user.is_staff:
            raise PermissionDenied("Specialists have read-only access to progress reports.")

        report.delete()
        return True

    @staticmethod
    def _generate_narrative_content(child, reporting_period, analytics, qualitative_notes, author):
        """
        Builds a comprehensive, readable narrative synthesizing developmental progress.
        """
        act_summary = analytics["activities_summary"]
        beh_summary = analytics["behaviors_summary"]
        trend = analytics["developmental_trend"]

        # Header Info
        child_name = child.name
        age = child.age
        diag = child.get_diagnosis_info_display()

        # Activities Overview
        total_act = act_summary["total_assigned"]
        comp_act = act_summary["total_completed"]
        comp_rate = act_summary["completion_rate"]
        avg_score = f"{act_summary['average_score']}%" if act_summary['average_score'] is not None else "N/A"

        # Top categories
        categories = act_summary.get("by_category", [])
        cat_highlights = []
        for c in categories[:3]:
            score_txt = f" (Avg: {c['average_score']}%)" if c['average_score'] is not None else ""
            cat_highlights.append(f"{c['name']}: {c['completed']}/{c['total']} completed{score_txt}")
        cat_text = "; ".join(cat_highlights) if cat_highlights else "No category breakdown available."

        # Behaviors Overview
        total_beh = beh_summary["total_incidents"]
        avg_intensity = f"{beh_summary['average_intensity']} / 5" if beh_summary['average_intensity'] is not None else "No incidents recorded"
        low_count = beh_summary["intensity_distribution"]["low"]
        med_count = beh_summary["intensity_distribution"]["medium"]
        high_count = beh_summary["intensity_distribution"]["high"]

        # Triggers & Interventions
        triggers = [t["trigger"] for t in beh_summary.get("top_triggers", [])]
        triggers_text = ", ".join(triggers) if triggers else "None documented"

        interventions = [i["intervention"] for i in beh_summary.get("top_interventions", [])]
        interventions_text = ", ".join(interventions) if interventions else "None documented"

        # Sections Narrative
        lines = [
            f"# Developmental Progress Report: {child_name}",
            f"**Reporting Period:** {reporting_period}",
            f"**Generated On:** {timezone.now().strftime('%B %d, %Y')}",
            f"**Author / Evaluator:** {author.get_full_name() or author.username} ({author.get_role_display()})",
            "",
            "## 1. Executive Summary & Clinical Background",
            f"{child_name} is currently {age} years old with a diagnosis of {diag}.",
            f"Overall Period Status: **{trend['label']}**.",
            f"Clinical Summary: {trend['narrative']}",
            "",
            "## 2. Developmental Activity Milestones & Routine Adherence",
            f"- **Activities Assigned:** {total_act}",
            f"- **Activities Completed:** {comp_act} ({comp_rate}% completion rate)",
            f"- **Average Performance Score:** {avg_score}",
            f"- **Key Developmental Domains:** {cat_text}",
            "",
            "## 3. Behavioral Observations & Sensory Regulation",
            f"- **Total Behavioral Incidents Observed:** {total_beh}",
            f"- **Average Intensity Rating:** {avg_intensity}",
            f"- **Intensity Distribution:** Low: {low_count} | Medium: {med_count} | High: {high_count}",
            f"- **Prevalent Sensory / Environmental Triggers:** {triggers_text}",
            f"- **Effective Interventions / Calming Strategies:** {interventions_text}",
            "",
            "## 4. Caregiver & Specialist Recommendations",
            "1. **Routine Continuity:** Maintain structured morning and bedtime visual routines to reduce transition anxiety.",
            "2. **Sensory Space Access:** Ensure calming sensory tools (deep pressure, weighted blanket, noise-dampening ear protection) are readily accessible upon early trigger signs.",
            "3. **Skill Reinforcement:** Continue encouraging engagement in emerging communication and social play exercises.",
        ]

        if qualitative_notes and qualitative_notes.strip():
            lines.extend([
                "",
                "## 5. Additional Clinical & Parental Notes",
                qualitative_notes.strip(),
            ])

        lines.extend([
            "",
            "---",
            "*Notice: This progress report synthesizes home and clinic developmental logs for supportive tracking and educational coordination. It does not replace formal clinical neuropsychological evaluation.*"
        ])

        return "\n".join(lines)
