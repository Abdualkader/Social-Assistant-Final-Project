"""
Activity Log API Views
Week 7: Activity Assignment and Completion Module
Protected by JWT Authentication and strict parent-child ownership authorization.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from api.responses import success_response
from api.services.activity_log_service import ActivityLogService
from api.serializers.activity_log_serializers import (
    ActivityLogSerializer,
    ActivityAssignmentCreateSerializer,
    ActivityCompletionSerializer,
)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def activity_log_list_create_view(request):
    """
    GET  /api/v1/activity-logs/
         List activity logs across authorized children.
         Query parameters: child_id, activity_id, status, completed

    POST /api/v1/activity-logs/
         Assign an activity from the library to a child.
         Request body:
         {
             "child_id": 1,
             "activity_id": 2,
             "notes": "Optional parent notes"
         }
    """
    user = request.user

    if request.method == 'GET':
        child_id = request.query_params.get('child_id')
        activity_id = request.query_params.get('activity_id')
        status_filter = request.query_params.get('status')
        completed = request.query_params.get('completed')

        queryset = ActivityLogService.get_user_activity_logs(
            user=user,
            child_id=child_id,
            activity_id=activity_id,
            status_filter=status_filter,
            completed=completed
        )

        serializer = ActivityLogSerializer(queryset, many=True)
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        # Support both child_id/activity_id and nested/legacy child/activity fields
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        if 'child' in data and 'child_id' not in data:
            data['child_id'] = data['child']
        if 'activity' in data and 'activity_id' not in data:
            data['activity_id'] = data['activity']

        serializer = ActivityAssignmentCreateSerializer(data=data)
        serializer.is_valid(raise_exception=True)

        child_id = serializer.validated_data['child_id']
        activity_id = serializer.validated_data['activity_id']
        notes = serializer.validated_data.get('notes', '')

        log = ActivityLogService.assign_activity(
            user=user,
            child_id=child_id,
            activity_id=activity_id,
            notes=notes
        )

        return success_response(
            data=ActivityLogSerializer(log).data,
            message="Activity successfully assigned to child.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def activity_log_detail_view(request, pk):
    """
    GET    /api/v1/activity-logs/{id}/ - Retrieve activity log details
    PUT    /api/v1/activity-logs/{id}/ - Update activity log or record completion & score
    PATCH  /api/v1/activity-logs/{id}/ - Partial update
    DELETE /api/v1/activity-logs/{id}/ - Cancel/delete activity assignment
    """
    user = request.user

    if request.method == 'GET':
        log = ActivityLogService.get_activity_log_by_id(user, pk)
        return success_response(data=ActivityLogSerializer(log).data)

    elif request.method in ('PUT', 'PATCH'):
        # Check if this is a completion action
        data = request.data
        is_complete_action = (
            data.get('completed') is True or
            data.get('completion_status') is True or
            str(data.get('assignment_status', '')).upper() == 'COMPLETED' or
            data.get('action') == 'complete'
        )

        if is_complete_action:
            serializer = ActivityCompletionSerializer(data=data)
            serializer.is_valid(raise_exception=True)
            score = serializer.validated_data.get('score')
            notes = serializer.validated_data.get('notes')
            status_val = serializer.validated_data.get('assignment_status')

            log = ActivityLogService.complete_activity(
                user=user,
                log_id=pk,
                score=score,
                notes=notes,
                status_val=status_val
            )
            message = "Activity marked as completed successfully."
        else:
            log = ActivityLogService.update_activity_log(
                user=user,
                log_id=pk,
                data=data
            )
            message = "Activity log updated successfully."

        return success_response(
            data=ActivityLogSerializer(log).data,
            message=message
        )

    elif request.method == 'DELETE':
        ActivityLogService.delete_activity_log(user, pk)
        return success_response(
            data={"id": pk},
            message="Activity assignment cancelled successfully."
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def child_activities_list_view(request, child_id):
    """
    GET /api/v1/children/{id}/activities/
    Lists all activity assignments and completion logs for a given child.
    Enforces that authenticated parents can ONLY access their own children.
    Supports query parameters:
      - status: 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED'
      - completed: 'true' / 'false'
    """
    user = request.user
    status_filter = request.query_params.get('status')
    completed = request.query_params.get('completed')

    queryset = ActivityLogService.get_child_activity_logs(
        user=user,
        child_id=child_id,
        status_filter=status_filter,
        completed=completed
    )

    serializer = ActivityLogSerializer(queryset, many=True)
    return success_response(
        data=serializer.data,
        meta={
            "child_id": child_id,
            "total_count": len(serializer.data),
            "completed_count": sum(1 for item in serializer.data if item['completion_status']),
            "pending_count": sum(1 for item in serializer.data if not item['completion_status'])
        }
    )
