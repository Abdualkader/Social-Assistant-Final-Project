"""
Social Assistant Platform - JWT Service
Handles generation, signing, and verification of JSON Web Tokens.
Uses django.conf.settings.SECRET_KEY as HMAC secret.
"""

import datetime
import jwt
from django.conf import settings
from django.utils import timezone


class JWTService:
    """
    Cryptographic JWT handling for user authentication and authorization.
    """
    ALGORITHM = 'HS256'
    DEFAULT_EXPIRY_HOURS = 24

    @classmethod
    def generate_token(cls, user, expires_in_hours: int = None) -> str:
        """
        Generate a signed JWT for the provided user.
        Includes user_id, email, role, full_name, iat, and exp claims.
        """
        if expires_in_hours is None:
            expires_in_hours = getattr(settings, 'JWT_EXPIRATION_HOURS', cls.DEFAULT_EXPIRY_HOURS)

        now = timezone.now()
        exp_time = now + datetime.timedelta(hours=expires_in_hours)

        payload = {
            'user_id': user.id,
            'email': user.email,
            'role': user.role,
            'full_name': user.get_full_name() or user.username,
            'iat': int(now.timestamp()),
            'exp': int(exp_time.timestamp()),
        }

        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=cls.ALGORITHM)
        return token

    @classmethod
    def decode_token(cls, token: str) -> dict:
        """
        Decode and verify the signature and expiration of a JWT.
        Raises jwt.ExpiredSignatureError, jwt.InvalidTokenError, or ValueError.
        """
        if not token:
            raise ValueError("Token is required.")

        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[cls.ALGORITHM],
            options={'require': ['exp', 'iat', 'user_id', 'role']}
        )
        return payload
