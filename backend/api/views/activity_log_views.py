"""
Activity Log API Views
Protected by JWT Authentication and RBAC.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework import status
from core.models import ActivityLog, User, SpecialistChildAssignment
from api.responses import success_response
from api.serializers.activity_log_serializers import ActivityLogSerializer


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def activity_log_list_create_view(request):
    """
    GET  /api/v1/activity-logs/ - List activity logs for authorized children
    POST /api/v1/activity-logs/ - Record or assign an activity
    Query params: child_id, activity_id, status
    """
    user = request.user

    if request.method == 'GET':
        child_id = request.query_params.get('child_id')
        activity_id = request.query_params.get('activity_id')
        assignment_status = request.query_params.get('status')

        queryset = ActivityLog.objects.select_related('child', 'activity', 'assigned_by').all()

        # RBAC scoping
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
        child = serializer.validated_data.get('child')

        # RBAC access verification for target child
        if user.role == User.Role.PARENT and child.parent_id != user.id:
            raise PermissionDenied("You do not have permission to log activities for another parent's child.")

        if user.role == User.Role.SPECIALIST:
            is_assigned = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not is_assigned:
                raise PermissionDenied("You are not assigned or authorized to log activities for this child.")

        log = serializer.save(assigned_by=user)
        return success_response(
            data=ActivityLogSerializer(log).data,
            message="Activity log recorded successfully.",
            status_code=status.HTTP_201_CREATED
        )
