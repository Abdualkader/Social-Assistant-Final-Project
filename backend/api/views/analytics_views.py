"""
Analytics Views Module
Week 11: Progress Analytics & Metric Calculations
Endpoints for querying child developmental analytics and family summary statistics.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from api.services.analytics_service import AnalyticsService
from api.responses import success_response, error_response
from core.models import Child, SpecialistChildAssignment, User


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def child_analytics_view(request, child_id):
    """
    GET /api/v1/children/{child_id}/analytics/?days=30
    Computes structured metrics and timeseries data for a child.
    """
    days_param = request.query_params.get('days', '30')
    try:
        days = int(days_param) if days_param and days_param.lower() != 'all' else None
    except ValueError:
        return error_response(
            message="Invalid 'days' parameter. Must be an integer or 'all'.",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    data = AnalyticsService.get_child_analytics(request.user, child_id, days=days)
    return success_response(
        data=data,
        message=f"Analytics computed successfully for {data['child']['name']}."
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_summary_view(request):
    """
    GET /api/v1/analytics/summary/
    High-level dashboard summary aggregating metrics across all authorized children.
    """
    user = request.user
    if user.is_staff or user.role == User.Role.ADMINISTRATOR:
        children = Child.objects.all()
    elif user.role == User.Role.PARENT:
        children = Child.objects.filter(parent=user)
    elif user.role == User.Role.SPECIALIST:
        assigned_ids = SpecialistChildAssignment.objects.filter(
            specialist=user,
            is_approved=True
        ).values_list('child_id', flat=True)
        children = Child.objects.filter(id__in=assigned_ids)
    else:
        children = Child.objects.none()

    days_param = request.query_params.get('days', '30')
    try:
        days = int(days_param) if days_param and days_param.lower() != 'all' else 30
    except ValueError:
        days = 30

    summaries = []
    for c in children:
        c_analytics = AnalyticsService.get_child_analytics(user, c.id, days=days)
        summaries.append({
            "child_id": c.id,
            "child_name": c.name,
            "diagnosis_info": c.diagnosis_info,
            "diagnosis_display": c.get_diagnosis_info_display(),
            "activities": {
                "total": c_analytics["activities_summary"]["total_assigned"],
                "completed": c_analytics["activities_summary"]["total_completed"],
                "completion_rate": c_analytics["activities_summary"]["completion_rate"],
                "avg_score": c_analytics["activities_summary"]["average_score"],
            },
            "behaviors": {
                "total": c_analytics["behaviors_summary"]["total_incidents"],
                "avg_intensity": c_analytics["behaviors_summary"]["average_intensity"],
            },
            "trend": c_analytics["developmental_trend"],
        })

    return success_response(
        data={
            "total_children": len(summaries),
            "timeframe_days": days,
            "children": summaries,
        },
        message="Analytics summary retrieved successfully."
    )
