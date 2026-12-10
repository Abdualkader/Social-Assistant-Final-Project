"""
Analytics Service Module
Week 11: Progress Analytics & Metric Calculations
Provides deep statistical analysis, rolling averages, category mastery distributions,
and developmental trends using Python statistical tools, Pandas, and NumPy.
"""

from datetime import timedelta
from collections import Counter
from django.utils import timezone
from django.db.models import Avg, Count, Q
from rest_framework.exceptions import PermissionDenied, NotFound

from core.models import Child, ActivityLog, BehaviorLog, SpecialistChildAssignment, User
import pandas as pd
import numpy as np


class AnalyticsService:
    """
    Comprehensive analytics calculations for a child's developmental activities
    and behavioral observations.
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
                raise PermissionDenied("You do not have authorization to view analytics for this child.")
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
    def get_child_analytics(cls, user, child_id, days=30):
        """
        Computes structured metrics and timeseries data for a single child over a specified timeframe.
        days=0 or None calculates all-time analytics.
        """
        try:
            child = Child.objects.select_related('parent').get(pk=child_id)
        except Child.DoesNotExist:
            raise NotFound(f"Child profile with ID #{child_id} not found.")

        cls.verify_child_access(user, child)

        # 1. Establish Timeframe
        now = timezone.now()
        start_date = None
        if days and days > 0:
            start_date = now - timedelta(days=days)

        # 2. Query Activity Logs
        activity_qs = ActivityLog.objects.filter(child=child).select_related('activity')
        if start_date:
            activity_qs = activity_qs.filter(
                Q(completed_at__gte=start_date) |
                Q(assigned_at__gte=start_date)
            )

        # 3. Query Behavior Logs
        behavior_qs = BehaviorLog.objects.filter(child=child)
        if start_date:
            behavior_qs = behavior_qs.filter(timestamp__gte=start_date)

        # 4. Activity Calculations
        activities_data = cls._calculate_activity_metrics(activity_qs, start_date, now)

        # 5. Behavior Calculations
        behaviors_data = cls._calculate_behavior_metrics(behavior_qs, start_date, now)

        # 6. Overall Developmental Trend & Status Synthesis
        developmental_trend = cls._compute_overall_trend(activities_data, behaviors_data)

        return {
            "child": {
                "id": child.id,
                "name": child.name,
                "age": child.age,
                "diagnosis_level": child.diagnosis_info,
                "diagnosis_display": child.get_diagnosis_info_display(),
                "parent_name": child.parent.get_full_name() or child.parent.username,
            },
            "timeframe": {
                "days": days if (days and days > 0) else "all_time",
                "start_date": start_date.isoformat() if start_date else None,
                "end_date": now.isoformat(),
            },
            "activities_summary": activities_data,
            "behaviors_summary": behaviors_data,
            "developmental_trend": developmental_trend,
            "generated_at": now.isoformat(),
        }

    @staticmethod
    def _calculate_activity_metrics(qs, start_date, end_date):
        logs = list(qs)
        total_assigned = len(logs)
        completed_logs = [l for l in logs if l.completion_status or l.assignment_status == ActivityLog.AssignmentStatus.COMPLETED]
        total_completed = len(completed_logs)
        pending_count = total_assigned - total_completed

        completion_rate = round((total_completed / total_assigned * 100), 1) if total_assigned > 0 else 0.0

        scores = [l.score for l in completed_logs if l.score is not None]
        avg_score = round(float(np.mean(scores)), 1) if scores else None
        highest_score = max(scores) if scores else None
        lowest_score = min(scores) if scores else None

        # Mastery Brackets
        mastered_count = sum(1 for s in scores if s >= 85)
        proficient_count = sum(1 for s in scores if 60 <= s < 85)
        needs_support_count = sum(1 for s in scores if s < 60)

        # Category Breakdown
        categories = {}
        for log in logs:
            cat = log.activity.category
            cat_display = log.activity.get_category_display()
            if cat not in categories:
                categories[cat] = {
                    "code": cat,
                    "name": cat_display,
                    "total": 0,
                    "completed": 0,
                    "scores": [],
                }
            categories[cat]["total"] += 1
            if log.completion_status or log.assignment_status == ActivityLog.AssignmentStatus.COMPLETED:
                categories[cat]["completed"] += 1
                if log.score is not None:
                    categories[cat]["scores"].append(log.score)

        categories_summary = []
        for cat_code, val in categories.items():
            cat_scores = val["scores"]
            cat_avg = round(float(np.mean(cat_scores)), 1) if cat_scores else None
            rate = round((val["completed"] / val["total"] * 100), 1) if val["total"] > 0 else 0.0
            categories_summary.append({
                "code": cat_code,
                "name": val["name"],
                "total": val["total"],
                "completed": val["completed"],
                "completion_rate": rate,
                "average_score": cat_avg,
            })
        categories_summary.sort(key=lambda x: x["total"], reverse=True)

        # Weekly Activity Timeline using Pandas
        weekly_timeline = []
        if completed_logs:
            records = []
            for l in completed_logs:
                date_val = l.completed_at or l.assigned_at
                ts = pd.to_datetime(date_val)
                if ts.tzinfo is not None:
                    ts = ts.tz_localize(None)
                records.append({
                    "date": ts,
                    "score": l.score if l.score is not None else np.nan,
                    "id": l.id
                })
            df = pd.DataFrame(records)
            df['week'] = df['date'].dt.to_period('W-SUN').apply(lambda r: r.start_time.strftime('%b %d'))
            grouped = df.groupby('week').agg(
                completed_count=('id', 'count'),
                avg_score=('score', 'mean')
            ).reset_index()

            for _, row in grouped.iterrows():
                weekly_timeline.append({
                    "week_label": row['week'],
                    "completed_count": int(row['completed_count']),
                    "avg_score": round(float(row['avg_score']), 1) if pd.notna(row['avg_score']) else None
                })

        return {
            "total_assigned": total_assigned,
            "total_completed": total_completed,
            "pending_count": pending_count,
            "completion_rate": completion_rate,
            "average_score": avg_score,
            "highest_score": highest_score,
            "lowest_score": lowest_score,
            "mastery_brackets": {
                "mastered": mastered_count,
                "proficient": proficient_count,
                "needs_support": needs_support_count,
            },
            "by_category": categories_summary,
            "weekly_timeline": weekly_timeline,
        }

    @staticmethod
    def _calculate_behavior_metrics(qs, start_date, end_date):
        logs = list(qs)
        total_incidents = len(logs)

        if total_incidents == 0:
            return {
                "total_incidents": 0,
                "average_intensity": None,
                "intensity_distribution": {
                    "low": 0,
                    "medium": 0,
                    "high": 0,
                },
                "by_type": [],
                "top_triggers": [],
                "top_interventions": [],
                "intensity_timeline": [],
            }

        intensities = [l.intensity for l in logs]
        avg_intensity = round(float(np.mean(intensities)), 2) if intensities else None

        # Intensity Breakdown: Low (1-2), Medium (3), High (4-5)
        low_count = sum(1 for i in intensities if i <= 2)
        medium_count = sum(1 for i in intensities if i == 3)
        high_count = sum(1 for i in intensities if i >= 4)

        # By Behavior Type
        type_counter = Counter(l.behavior_type for l in logs)
        type_display_map = dict(BehaviorLog.BehaviorType.choices)
        by_type = [
            {
                "type": b_type,
                "name": type_display_map.get(b_type, b_type),
                "count": count,
                "percentage": round(count / total_incidents * 100, 1),
            }
            for b_type, count in type_counter.most_common()
        ]

        # Top Triggers
        triggers = [l.trigger_description.strip() for l in logs if l.trigger_description and l.trigger_description.strip()]
        trigger_counter = Counter(triggers)
        top_triggers = [
            {"trigger": trig, "count": cnt}
            for trig, cnt in trigger_counter.most_common(5)
        ]

        # Top Interventions
        interventions = [l.intervention_used.strip() for l in logs if l.intervention_used and l.intervention_used.strip()]
        intervention_counter = Counter(interventions)
        top_interventions = [
            {"intervention": interv, "count": cnt}
            for interv, cnt in intervention_counter.most_common(5)
        ]

        # Daily / Weekly Intensity Trend via Pandas
        intensity_timeline = []
        records = [{
            "date": pd.to_datetime(l.timestamp),
            "intensity": l.intensity,
            "id": l.id
        } for l in logs]
        df = pd.DataFrame(records)
        df['day'] = df['date'].dt.strftime('%b %d')
        grouped = df.groupby('day', sort=False).agg(
            incident_count=('id', 'count'),
            avg_intensity=('intensity', 'mean')
        ).reset_index()

        for _, row in grouped.iterrows():
            intensity_timeline.append({
                "date_label": row['day'],
                "incident_count": int(row['incident_count']),
                "avg_intensity": round(float(row['avg_intensity']), 2)
            })

        return {
            "total_incidents": total_incidents,
            "average_intensity": avg_intensity,
            "intensity_distribution": {
                "low": low_count,
                "medium": medium_count,
                "high": high_count,
            },
            "by_type": by_type,
            "top_triggers": top_triggers,
            "top_interventions": top_interventions,
            "intensity_timeline": intensity_timeline,
        }

    @staticmethod
    def _compute_overall_trend(activities_data, behaviors_data):
        """
        Synthesizes activities and behaviors to compute progress indicators.
        Returns overall status, trend badge ('improving', 'stable', 'needs_attention'),
        and clinical narrative summary.
        """
        comp_rate = activities_data.get("completion_rate", 0.0)
        avg_score = activities_data.get("average_score")
        avg_intensity = behaviors_data.get("average_intensity")
        total_behaviors = behaviors_data.get("total_incidents", 0)

        # Baseline evaluation
        status = "STEADY"
        trend_label = "Steady Developmental Routine"
        trend_color = "#0284c7"
        narrative_points = []

        if comp_rate >= 75 and (avg_score is None or avg_score >= 80):
            if avg_intensity is None or avg_intensity <= 2.5:
                status = "IMPROVING"
                trend_label = "Strong Developmental Progress & High Engagement"
                trend_color = "#16a34a"
                narrative_points.append("Consistent routine adherence with high activity completion rates.")
            else:
                status = "STEADY"
                trend_label = "Active Engagement with Sensory Sensitivity"
                trend_color = "#0284c7"
                narrative_points.append("Strong completion of exercises, though sensory triggers require continued monitoring.")
        elif comp_rate < 50 or (avg_intensity is not None and avg_intensity >= 3.8):
            status = "NEEDS_ATTENTION"
            trend_label = "Requires Routine Adaptation & Sensory Calming"
            trend_color = "#d97706"
            narrative_points.append("Activity completion is emerging; consider shortening exercise durations or introducing visual aids.")
        else:
            status = "STEADY"
            trend_label = "Moderate Progress & Routine Consolidation"
            trend_color = "#0284c7"
            narrative_points.append("Child is actively participating in scheduled activities with predictable behavior patterns.")

        if total_behaviors > 0 and behaviors_data.get("intensity_distribution", {}).get("high", 0) > 0:
            narrative_points.append(f"{behaviors_data['intensity_distribution']['high']} high-intensity episode(s) observed. De-escalation strategies should remain accessible.")

        if not narrative_points:
            narrative_points.append("Initial baseline data recorded. Continue regular logging to enrich trend predictions.")

        return {
            "status": status,
            "label": trend_label,
            "color": trend_color,
            "narrative": " ".join(narrative_points),
        }
