"""
Activity API Views
Protected by JWT Authentication.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from api.responses import success_response
from api.serializers.activity_serializers import ActivitySerializer
from api.services.activity_service import ActivityService


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_list_view(request):
    """
    GET /api/v1/activities/ - List all developmental & sensory activities
    Optional query params: category, difficulty
    """
    category = request.query_params.get('category')
    difficulty = request.query_params.get('difficulty')

    activities = ActivityService.get_activities(category=category, difficulty=difficulty)
    serializer = ActivitySerializer(activities, many=True)
    return success_response(
        data=serializer.data,
        meta={
            "count": len(serializer.data),
            "filters": {
                "category": category,
                "difficulty": difficulty
            }
        }
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_detail_view(request, pk):
    """
    GET /api/v1/activities/<pk>/ - Retrieve specific activity instructions and learning goals
    """
    activity = ActivityService.get_activity_by_id(pk)
    serializer = ActivitySerializer(activity)
    return success_response(data=serializer.data)
