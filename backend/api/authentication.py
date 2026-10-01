"""
Social Assistant Platform - JWT Authentication Class
Integrates JWTService with Django REST Framework's authentication system.
"""

import jwt
from django.contrib.auth import get_user_model
from rest_framework import authentication, exceptions
from api.services.jwt_service import JWTService

User = get_user_model()


class JWTAuthentication(authentication.BaseAuthentication):
    """
    Custom JWT Authentication backend for Django REST Framework.
    Extracts Bearer token from 'Authorization: Bearer <token>' header.
    """
    keyword = 'Bearer'

    def authenticate(self, request):
        auth_header = authentication.get_authorization_header(request).split()

        if not auth_header:
            return None

        if auth_header[0].decode().lower() != self.keyword.lower():
            return None

        if len(auth_header) == 1:
            msg = 'Invalid token header. No credentials provided.'
            raise exceptions.AuthenticationFailed(msg, code='BAD_AUTHORIZATION_HEADER')
        elif len(auth_header) > 2:
            msg = 'Invalid token header. Token string should not contain spaces.'
            raise exceptions.AuthenticationFailed(msg, code='BAD_AUTHORIZATION_HEADER')

        try:
            token_str = auth_header[1].decode('utf-8')
        except UnicodeError:
            msg = 'Invalid token header. Token string should not contain invalid characters.'
            raise exceptions.AuthenticationFailed(msg, code='BAD_AUTHORIZATION_HEADER')

        return self.authenticate_credentials(token_str)

    def authenticate_credentials(self, token_str: str):
        try:
            payload = JWTService.decode_token(token_str)
        except jwt.ExpiredSignatureError:
            raise exceptions.AuthenticationFailed(
                'Authentication token has expired.',
                code='TOKEN_EXPIRED'
            )
        except jwt.InvalidTokenError:
            raise exceptions.AuthenticationFailed(
                'Invalid authentication token signature or payload.',
                code='INVALID_TOKEN'
            )
        except Exception as e:
            raise exceptions.AuthenticationFailed(
                f'Token authentication failed: {str(e)}',
                code='AUTHENTICATION_FAILED'
            )

        user_id = payload.get('user_id')
        if not user_id:
            raise exceptions.AuthenticationFailed(
                'Invalid token payload: missing user identifier.',
                code='INVALID_TOKEN'
            )

        user = User.objects.filter(id=user_id).first()
        if not user:
            raise exceptions.AuthenticationFailed(
                'User not found.',
                code='USER_NOT_FOUND'
            )

        if not user.is_active:
            raise exceptions.AuthenticationFailed(
                'User account is disabled.',
                code='USER_INACTIVE'
            )

        return (user, token_str)

    def authenticate_header(self, request):
        return self.keyword
