"""
Child API Views
Enforces JWT authentication and Role-Based Access Control (RBAC).
Week 5: Full CRUD operations for child profiles.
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
        from rest_framework.exceptions import PermissionDenied
        from core.models import User
        if request.user.role == User.Role.SPECIALIST:
            raise PermissionDenied("Specialists and teachers cannot create child profiles.")

        serializer = ChildCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        child = ChildService.create_child(serializer.validated_data, request.user)
        output_serializer = ChildSerializer(child)
        return success_response(
            data=output_serializer.data,
            message="Child profile created successfully.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def child_detail_view(request, pk):
    """
    GET    /api/v1/children/<pk>/ - Retrieve single child details (Protected by RBAC)
    PUT    /api/v1/children/<pk>/ - Update complete child profile (Parents & Admins only)
    PATCH  /api/v1/children/<pk>/ - Partially update child profile (Parents & Admins only)
    DELETE /api/v1/children/<pk>/ - Delete child profile (Owning Parent & Admins only)
    """
    if request.method == 'GET':
        child = ChildService.get_child_by_id(pk, request.user)
        serializer = ChildSerializer(child)
        return success_response(data=serializer.data)

    elif request.method in ('PUT', 'PATCH'):
        partial = (request.method == 'PATCH')
        child = ChildService.get_child_by_id(pk, request.user)
        serializer = ChildSerializer(child, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated_child = ChildService.update_child(pk, serializer.validated_data, request.user)
        output_serializer = ChildSerializer(updated_child)
        return success_response(
            data=output_serializer.data,
            message="Child profile updated successfully.",
            status_code=status.HTTP_200_OK
        )

    elif request.method == 'DELETE':
        ChildService.delete_child(pk, request.user)
        return success_response(
            data=None,
            message="Child profile deleted successfully.",
            status_code=status.HTTP_200_OK
        )
