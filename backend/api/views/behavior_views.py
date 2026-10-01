"""
Behavior Log API Views
Protected by JWT Authentication and RBAC.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from api.responses import success_response
from api.serializers.behavior_serializers import BehaviorLogSerializer
from api.services.behavior_service import BehaviorService


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def behavior_list_create_view(request):
    """
    GET  /api/v1/behavior-logs/ - List behavioral observations for authorized children
    POST /api/v1/behavior-logs/ - Record a new behavior episode
    Query params: child_id, min_intensity, behavior_type
    """
    if request.method == 'GET':
        child_id = request.query_params.get('child_id')
        min_intensity = request.query_params.get('min_intensity')
        behavior_type = request.query_params.get('behavior_type')

        logs = BehaviorService.get_behavior_logs(
            user=request.user,
            child_id=child_id,
            min_intensity=min_intensity,
            behavior_type=behavior_type
        )
        serializer = BehaviorLogSerializer(logs, many=True)
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        serializer = BehaviorLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = BehaviorService.create_behavior_log(serializer.validated_data, request.user)
        output_serializer = BehaviorLogSerializer(log)
        return success_response(
            data=output_serializer.data,
            message="Behavior observation recorded successfully.",
            status_code=status.HTTP_201_CREATED
        )
