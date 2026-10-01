"""
Social Assistant Platform - Authentication Service
Encapsulates business operations for user registration, authentication, token generation, and profile management.
"""

from django.contrib.auth import get_user_model
from api.serializers.auth_serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    UserProfileUpdateSerializer
)
from api.services.jwt_service import JWTService

User = get_user_model()


class AuthService:
    """
    Service layer providing authentication logic and user profile management.
    """

    @classmethod
    def register_user(cls, data: dict) -> dict:
        """
        Validate and register a new user, returning signed JWT and safe user profile.
        """
        serializer = UserRegistrationSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        token = JWTService.generate_token(user)
        user_data = UserProfileSerializer(user).data

        return {
            'token': token,
            'user': user_data,
        }

    @classmethod
    def authenticate_user(cls, data: dict) -> dict:
        """
        Validate login credentials, returning signed JWT and safe user profile.
        """
        serializer = UserLoginSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        token = JWTService.generate_token(user)
        user_data = UserProfileSerializer(user).data

        return {
            'token': token,
            'user': user_data,
        }

    @classmethod
    def update_user_profile(cls, user, data: dict, partial: bool = True) -> dict:
        """
        Validate and update editable profile fields for the authenticated user.
        Ensures user ID, role, and security credentials remain protected.
        """
        serializer = UserProfileUpdateSerializer(user, data=data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated_user = serializer.save()

        refreshed_token = JWTService.generate_token(updated_user)
        user_data = UserProfileSerializer(updated_user).data

        return {
            'token': refreshed_token,
            'user': user_data,
        }
