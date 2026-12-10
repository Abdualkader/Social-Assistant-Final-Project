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
    def register_user(cls, data: dict, request=None) -> dict:
        """
        Validate and register a new user, returning signed JWT and safe user profile.
        Records registration and initial login into the database.
        """
        from django.utils import timezone
        from core.models import LoginLog

        serializer = UserRegistrationSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Update last_login in User table (Recorded in database)
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        # Record login entry in LoginLog table
        ip_addr = None
        user_agent = ''
        if request:
            x_forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
            ip_addr = x_forwarded.split(',')[0].strip() if x_forwarded else request.META.get('REMOTE_ADDR')
            user_agent = request.META.get('HTTP_USER_AGENT', '')[:255]

        LoginLog.objects.create(
            user=user,
            ip_address=ip_addr,
            user_agent=user_agent,
            status='REGISTERED_AND_LOGGED_IN'
        )

        token = JWTService.generate_token(user)
        user_data = UserProfileSerializer(user).data

        return {
            'token': token,
            'user': user_data,
        }

    @classmethod
    def authenticate_user(cls, data: dict, request=None) -> dict:
        """
        Validate login credentials, returning signed JWT and safe user profile.
        Records login timestamp in core_user and audit entry in core_loginlog table.
        Directly implements doctor requirement: 'تسجيل الدخول يشتغل ويتسجل في الداتا بيس'
        """
        from django.utils import timezone
        from core.models import LoginLog

        serializer = UserLoginSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        # 1. Update last_login in User table (recorded in database)
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        # 2. Insert audit entry in LoginLog table (recorded in database)
        ip_addr = None
        user_agent = ''
        if request:
            x_forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
            ip_addr = x_forwarded.split(',')[0].strip() if x_forwarded else request.META.get('REMOTE_ADDR')
            user_agent = request.META.get('HTTP_USER_AGENT', '')[:255]

        LoginLog.objects.create(
            user=user,
            ip_address=ip_addr,
            user_agent=user_agent,
            status='SUCCESS'
        )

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
