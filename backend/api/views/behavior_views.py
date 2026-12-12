"""
Behavior Log API Views
Week 8: Behavior Logging Module
Protected by JWT Authentication and strict parent-child ownership authorization.
"""

from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from core.models import Child, BehaviorLog
from api.responses import success_response
from api.serializers.behavior_serializers import BehaviorLogSerializer
from api.services.behavior_service import BehaviorService


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def child_behavior_list_create_view(request, child_id):
    """
    GET  /api/v1/children/{id}/behavior-logs/
         List behavioral observations for a specific child with optional filtering.
         Query parameters:
           - intensity: 'Low', 'Medium', 'High' or integer 1-5
           - min_intensity: integer 1-5
           - date: 'YYYY-MM-DD'
           - date_from: 'YYYY-MM-DD'
           - date_to: 'YYYY-MM-DD'
           - behavior_type: e.g. 'SENSORY_OVERLOAD', 'MELTDOWN'

    POST /api/v1/children/{id}/behavior-logs/
         Record a new behavior observation for this child.
         Request body:
         {
             "observation": "Sensory overload during vacuum cleaning",
             "event_description": "Child covered ears and curled into a ball when vacuum was turned on.",
             "intensity": "Medium",
             "behavior_type": "SENSORY_OVERLOAD",
             "trigger_description": "Loud motorized appliance sound",
             "intervention_used": "Offered noise-cancelling headphones and weighted lap pad",
             "timestamp": "2026-11-02T16:30:00Z"
         }
    """
    user = request.user

    # 1. Authorize child access upfront
    child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)
    BehaviorService.verify_child_access(user, child)

    if request.method == 'GET':
        intensity = request.query_params.get('intensity')
        min_intensity = request.query_params.get('min_intensity')
        date = request.query_params.get('date')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        behavior_type = request.query_params.get('behavior_type')

        logs = BehaviorService.get_child_behavior_logs(
            user=user,
            child_id=child_id,
            intensity=intensity,
            min_intensity=min_intensity,
            date=date,
            date_from=date_from,
            date_to=date_to,
            behavior_type=behavior_type
        )
        serializer = BehaviorLogSerializer(logs, many=True)
        return success_response(
            data=serializer.data,
            meta={
                "child_id": child_id,
                "count": len(serializer.data)
            }
        )

    elif request.method == 'POST':
        serializer = BehaviorLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = BehaviorService.create_behavior_log(
            user=user,
            validated_data=serializer.validated_data,
            child_id=child_id
        )
        output_serializer = BehaviorLogSerializer(log)
        return success_response(
            data=output_serializer.data,
            message="Behavior observation recorded successfully.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def behavior_detail_view(request, pk):
    """
    GET    /api/v1/behavior-logs/{id}/ - Retrieve detailed behavior observation
    PUT    /api/v1/behavior-logs/{id}/ - Full update of observation
    PATCH  /api/v1/behavior-logs/{id}/ - Partial update
    DELETE /api/v1/behavior-logs/{id}/ - Delete behavior observation record
    """
    user = request.user

    # 1. Fetch log and authorize access upfront
    log = get_object_or_404(BehaviorLog.objects.select_related('child', 'child__parent'), pk=pk)
    BehaviorService.verify_child_access(user, log.child, allow_specialist=(request.method != 'DELETE'))

    if request.method == 'GET':
        return success_response(data=BehaviorLogSerializer(log).data)

    elif request.method in ('PUT', 'PATCH'):
        partial = (request.method == 'PATCH')
        serializer = BehaviorLogSerializer(instance=log, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated_log = BehaviorService.update_behavior_log(
            user=user,
            log_id=pk,
            validated_data=serializer.validated_data
        )
        return success_response(
            data=BehaviorLogSerializer(updated_log).data,
            message="Behavior observation updated successfully."
        )

    elif request.method == 'DELETE':
        BehaviorService.delete_behavior_log(user=user, log_id=pk)
        return success_response(
            data={"id": pk},
            message="Behavior observation deleted successfully."
        )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def behavior_list_create_view(request):
    """
    GET  /api/v1/behavior-logs/
         List behavioral observations across all authorized children.
         Query params: child_id, intensity, min_intensity, date, date_from, date_to, behavior_type

    POST /api/v1/behavior-logs/
         Record a new behavior observation specifying child ID in body.
    """
    user = request.user

    if request.method == 'GET':
        child_id = request.query_params.get('child_id')
        intensity = request.query_params.get('intensity')
        min_intensity = request.query_params.get('min_intensity')
        date = request.query_params.get('date')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        behavior_type = request.query_params.get('behavior_type')

        logs = BehaviorService.get_behavior_logs(
            user=user,
            child_id=child_id,
            intensity=intensity,
            min_intensity=min_intensity,
            date=date,
            date_from=date_from,
            date_to=date_to,
            behavior_type=behavior_type
        )
        serializer = BehaviorLogSerializer(logs, many=True)
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        # Support child_id in body if passed as child_id or child
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        if 'child_id' in data and 'child' not in data:
            data['child'] = data['child_id']

        serializer = BehaviorLogSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        log = BehaviorService.create_behavior_log(
            user=user,
            validated_data=serializer.validated_data
        )
        output_serializer = BehaviorLogSerializer(log)
        return success_response(
            data=output_serializer.data,
            message="Behavior observation recorded successfully.",
            status_code=status.HTTP_201_CREATED
        )
