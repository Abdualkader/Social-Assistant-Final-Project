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
