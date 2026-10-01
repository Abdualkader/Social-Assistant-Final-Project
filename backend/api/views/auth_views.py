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
        result = AuthService.register_user(request.data)
        return success_response(
            data=result,
            message="User account registered successfully.",
            status_code=status.HTTP_201_CREATED
        )


class LoginView(APIView):
    """
    POST /api/v1/auth/login/
    Authenticate credentials and issue a signed JWT access token.
    Public endpoint (AllowAny).
    """
    permission_classes = [AllowAny]

    def post(self, request):
        result = AuthService.authenticate_user(request.data)
        return success_response(
            data=result,
            message="Login successful.",
            status_code=status.HTTP_200_OK
        )


class CurrentUserProfileView(APIView):
    """
    GET /api/v1/auth/me/
    Retrieve authenticated user profile and permissions metadata.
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
