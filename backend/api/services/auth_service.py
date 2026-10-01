"""
Social Assistant Platform - Authentication Service
Encapsulates business operations for user registration, authentication, and token generation.
"""

from django.contrib.auth import get_user_model
from api.serializers.auth_serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer
)
from api.services.jwt_service import JWTService

User = get_user_model()


class AuthService:
    """
    Service layer providing authentication logic.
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
