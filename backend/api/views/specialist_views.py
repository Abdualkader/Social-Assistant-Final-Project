"""
Specialist Views Module
Week 13: Dedicated Teacher / Specialist Dashboard & Caseload Management
Endpoints for specialist caseload analytics, directory lookups, and link authorizations.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from api.services.specialist_service import SpecialistService
from api.serializers.specialist_serializers import (
    SpecialistDirectorySerializer,
    SpecialistAssignmentSerializer,
    CreateAssignmentRequestSerializer,
    UpdateAssignmentApprovalSerializer,
)
from api.responses import success_response, error_response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def specialist_dashboard_view(request):
    """
    GET /api/v1/specialist/dashboard/
    Retrieves full clinical dashboard summary for the logged-in specialist or admin.
    """
    data = SpecialistService.get_specialist_dashboard_summary(request.user)
    return success_response(
        data=data,
        message="Specialist clinical caseload dashboard retrieved successfully."
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def specialist_directory_view(request):
    """
    GET /api/v1/specialists/
    Returns the public directory of verified specialists for parent consultation.
    """
    specialists = SpecialistService.get_specialist_directory()
    serializer = SpecialistDirectorySerializer(specialists, many=True)
    return success_response(
        data=serializer.data,
        message="Verified specialists directory retrieved successfully."
    )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def specialist_assignment_list_create_view(request):
    """
    GET  /api/v1/specialist/assignments/ - List assignments for current user
    POST /api/v1/specialist/assignments/ - Request or grant a specialist link
    """
    if request.method == 'GET':
        assignments = SpecialistService.get_user_assignments(request.user)
        serializer = SpecialistAssignmentSerializer(assignments, many=True)
        return success_response(
            data=serializer.data,
            message="Specialist assignments retrieved successfully."
        )

    # POST: Create / Request Link
    serializer = CreateAssignmentRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return error_response(
            message="Invalid specialist assignment payload.",
            details=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    assignment = SpecialistService.request_assignment(request.user, serializer.validated_data)
    out_serializer = SpecialistAssignmentSerializer(assignment)
    status_label = "approved" if assignment.is_approved else "pending parental approval"
    return success_response(
        data=out_serializer.data,
        message=f"Specialist link successfully created ({status_label}).",
        status_code=status.HTTP_201_CREATED
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def specialist_assignment_approve_view(request, pk):
    """
    POST /api/v1/specialist/assignments/{pk}/approve/
    Parent or Admin approves or rejects a specialist link authorization.
    """
    serializer = UpdateAssignmentApprovalSerializer(data=request.data)
    if not serializer.is_valid():
        return error_response(
            message="Invalid approval payload.",
            details=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    is_approved = serializer.validated_data['is_approved']
    assignment = SpecialistService.approve_assignment(request.user, pk, is_approved=is_approved)
    out_serializer = SpecialistAssignmentSerializer(assignment)
    action_label = "approved" if is_approved else "set to pending/unapproved"
    return success_response(
        data=out_serializer.data,
        message=f"Specialist assignment successfully {action_label}."
    )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def specialist_assignment_detail_view(request, pk):
    """
    DELETE /api/v1/specialist/assignments/{pk}/
    Revokes / unlinks an existing specialist assignment.
    """
    SpecialistService.revoke_assignment(request.user, pk)
    return success_response(
        data={"id": pk, "unlinked": True},
        message="Specialist assignment link successfully revoked."
    )
