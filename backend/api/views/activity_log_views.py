"""
Activity Log API Views
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework import status
from core.models import ActivityLog
from api.responses import success_response
from api.serializers.activity_log_serializers import ActivityLogSerializer


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def activity_log_list_create_view(request):
    """
    GET  /api/v1/activity-logs/ - List activity logs
    POST /api/v1/activity-logs/ - Record or assign an activity
    Query params: child_id, activity_id, status
    """
    if request.method == 'GET':
        child_id = request.query_params.get('child_id')
        activity_id = request.query_params.get('activity_id')
        assignment_status = request.query_params.get('status')

        queryset = ActivityLog.objects.select_related('child', 'activity', 'assigned_by').all()
        if child_id:
            queryset = queryset.filter(child_id=child_id)
        if activity_id:
            queryset = queryset.filter(activity_id=activity_id)
        if assignment_status:
            queryset = queryset.filter(assignment_status__iexact=assignment_status)

        serializer = ActivityLogSerializer(queryset, many=True)
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        serializer = ActivityLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = serializer.save()
        return success_response(
            data=ActivityLogSerializer(log).data,
            message="Activity log recorded successfully.",
            status_code=status.HTTP_201_CREATED
        )
