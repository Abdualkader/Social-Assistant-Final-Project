"""
Activity API Views
Protected by JWT Authentication.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from api.responses import success_response
from api.serializers.activity_serializers import ActivitySerializer
from api.services.activity_service import ActivityService


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def activity_list_view(request):
    """
    GET  /api/v1/activities/ - List all developmental & sensory activities
    POST /api/v1/activities/ - Create a new developmental activity in the catalog
    """
    if request.method == 'POST':
        serializer = ActivitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        activity = ActivityService.create_activity(serializer.validated_data)
        output_serializer = ActivitySerializer(activity)
        return success_response(
            data=output_serializer.data,
            message="Activity created successfully.",
            status_code=status.HTTP_201_CREATED
        )

    category = request.query_params.get('category')
    difficulty = request.query_params.get('difficulty')
    search = request.query_params.get('search') or request.query_params.get('q')

    activities = ActivityService.get_activities(
        category=category,
        difficulty=difficulty,
        search=search
    )
    serializer = ActivitySerializer(activities, many=True)
    meta_info = ActivityService.get_categories_meta()

    return success_response(
        data=serializer.data,
        meta={
            "count": len(serializer.data),
            "filters": {
                "category": category,
                "difficulty": difficulty,
                "search": search,
            },
            "available_categories": meta_info['categories'],
            "available_difficulties": meta_info['difficulties'],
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


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_categories_view(request):
    """
    GET /api/v1/activities/categories/ - Retrieve data-driven categories and difficulty options
    """
    meta_info = ActivityService.get_categories_meta()
    return success_response(data=meta_info)

