"""
Social Assistant Platform - Authentication Views
API endpoints for user registration, login, current profile inspection, and logout.
"""

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated

from api.responses import success_response
from api.services.auth_service import AuthService
from api.serializers.auth_serializers import UserProfileSerializer


class RegisterView(APIView):
    """
    POST /api/v1/auth/register/
    Register a new parent or specialist user account.
    Public endpoint (AllowAny).
    """
    permission_classes = [AllowAny]

    def post(self, request):
        result = AuthService.register_user(request.data, request=request)
        return success_response(
            data=result,
            message="User account registered successfully.",
            status_code=status.HTTP_201_CREATED
        )


class LoginView(APIView):
    """
    POST /api/v1/auth/login/
    Authenticate credentials and issue a signed JWT access token.
    Records login event in the database (last_login timestamp and LoginLog audit entry).
    Public endpoint (AllowAny).
    """
    permission_classes = [AllowAny]

    def post(self, request):
        result = AuthService.authenticate_user(request.data, request=request)
        return success_response(
            data=result,
            message="Login successful.",
            status_code=status.HTTP_200_OK
        )


class CurrentUserProfileView(APIView):
    """
    GET /api/v1/auth/me/ or GET /api/v1/profile/
    Retrieve authenticated user profile and permissions metadata.

    PUT /api/v1/profile/ or PUT /api/v1/auth/me/
    Update editable profile fields (name, email, phone, profile_metadata).

    PATCH /api/v1/profile/ or PATCH /api/v1/auth/me/
    Partially update editable profile fields.
    Protected endpoint (IsAuthenticated).
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return success_response(
            data=serializer.data,
            message="User profile retrieved successfully.",
            status_code=status.HTTP_200_OK
        )

    def put(self, request):
        result = AuthService.update_user_profile(request.user, request.data, partial=False)
        return success_response(
            data=result,
            message="User profile updated successfully.",
            status_code=status.HTTP_200_OK
        )

    def patch(self, request):
        result = AuthService.update_user_profile(request.user, request.data, partial=True)
        return success_response(
            data=result,
            message="User profile updated successfully.",
            status_code=status.HTTP_200_OK
        )


class LogoutView(APIView):
    """
    POST /api/v1/auth/logout/
    Client token invalidation confirmation.
    Protected endpoint (IsAuthenticated).
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return success_response(
            data=None,
            message="Logged out successfully. Please clear client-side token storage.",
            status_code=status.HTTP_200_OK
        )
