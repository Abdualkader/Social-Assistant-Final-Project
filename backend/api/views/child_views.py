"""
Child API Views
Enforces JWT authentication and Role-Based Access Control (RBAC).
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from api.responses import success_response
from api.serializers.child_serializers import ChildSerializer, ChildCreateSerializer
from api.services.child_service import ChildService


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def child_list_create_view(request):
    """
    GET  /api/v1/children/ - List children authorized for current user
         (Parents see own children; Specialists see assigned children; Admins see all)
    POST /api/v1/children/ - Create a child profile (Parents & Admins only)
    """
    if request.method == 'GET':
        parent_id = request.query_params.get('parent_id')
        children = ChildService.get_children(request.user, parent_id=parent_id)
        serializer = ChildSerializer(children, many=True)
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        serializer = ChildCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        child = ChildService.create_child(serializer.validated_data, request.user)
        output_serializer = ChildSerializer(child)
        return success_response(
            data=output_serializer.data,
            message="Child profile created successfully.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def child_detail_view(request, pk):
    """
    GET /api/v1/children/<pk>/ - Retrieve single child details (Protected by RBAC)
    """
    child = ChildService.get_child_by_id(pk, request.user)
    serializer = ChildSerializer(child)
    return success_response(data=serializer.data)
