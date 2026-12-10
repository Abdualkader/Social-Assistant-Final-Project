"""
Social Assistant Platform - Authentication Serializers
Handles registration validation, secure password checks, login, and safe user serialization.
"""

import re
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers, exceptions

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for new user registration.
    Enforces strong password rules, email uniqueness, and RBAC role restrictions.
    """
    name = serializers.CharField(
        max_length=200,
        required=True,
        write_only=True,
        help_text="User's full name"
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        help_text="Password (min 8 characters, letters & digits required)"
    )
    role = serializers.ChoiceField(
        choices=[
            (User.Role.PARENT, 'Parent'),
            (User.Role.SPECIALIST, 'Teacher / Specialist'),
        ],
        default=User.Role.PARENT,
        help_text="Target role: PARENT or SPECIALIST. (ADMINISTRATOR cannot be self-registered)"
    )

    class Meta:
        model = User
        fields = [
            'id',
            'name',
            'email',
            'password',
            'role',
            'phone_number',
        ]
        read_only_fields = ['id']

    def validate_email(self, value):
        normalized_email = value.lower().strip()
        if User.objects.filter(email__iexact=normalized_email).exists():
            raise serializers.ValidationError("An account with this email address already exists.")
        return normalized_email

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")

        if not re.search(r'[A-Za-z]', value):
            raise serializers.ValidationError("Password must contain at least one letter.")

        if not re.search(r'\d', value):
            raise serializers.ValidationError("Password must contain at least one numeric digit.")

        try:
            validate_password(value)
        except DjangoValidationError as err:
            raise serializers.ValidationError(list(err.messages))

        return value

    def create(self, validated_data):
        full_name = validated_data.pop('name', '').strip()
        password = validated_data.pop('password')
        email = validated_data.get('email').lower().strip()

        # Split full name into first and last name
        name_parts = full_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        # Use email prefix as fallback username
        username = email.split('@')[0]
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1

        user = User(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=validated_data.get('role', User.Role.PARENT),
            phone_number=validated_data.get('phone_number', '')
        )
        # Hash password securely via Django PBKDF2/Argon2
        user.set_password(password)
        user.save()
        return user


class UserLoginSerializer(serializers.Serializer):
    """
    Serializer for user authentication / login.
    Validates credentials without disclosing whether the email or password was wrong.
    """
    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )

    def validate(self, attrs):
        email = attrs.get('email', '').lower().strip()
        password = attrs.get('password', '')

        if not email or not password:
            raise serializers.ValidationError({
                "credentials": "Both email and password are required."
            })

        user = User.objects.filter(email__iexact=email).first()

        # Generic error message to prevent account enumeration
        if not user or not user.check_password(password):
            raise exceptions.AuthenticationFailed(
                "Invalid email or password.",
                code="INVALID_CREDENTIALS"
            )

        if not user.is_active:
            raise exceptions.AuthenticationFailed(
                "This account has been disabled. Please contact support.",
                code="ACCOUNT_DISABLED"
            )

        attrs['user'] = user
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Safe public/private representation of a User. Never exposes passwords.
    """
    name = serializers.SerializerMethodField()
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'name',
            'first_name',
            'last_name',
            'email',
            'role',
            'role_display',
            'phone_number',
            'profile_metadata',
            'last_login',
            'created_at',
        ]
        read_only_fields = ['id', 'email', 'role', 'role_display', 'last_login', 'created_at']

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating editable user profile information.
    Strictly forbids modifying user ID, security/password fields, or authorization role.
    """
    name = serializers.CharField(
        required=False,
        max_length=200,
        allow_blank=False,
        help_text="Full name (automatically distributed to first_name and last_name)"
    )
    email = serializers.EmailField(required=False)
    phone_number = serializers.CharField(required=False, max_length=30, allow_blank=True)
    profile_metadata = serializers.JSONField(required=False)

    class Meta:
        model = User
        fields = [
            'name',
            'first_name',
            'last_name',
            'email',
            'phone_number',
            'profile_metadata',
        ]

    def validate_name(self, value):
        trimmed = value.strip()
        if len(trimmed) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters long.")
        if len(trimmed) > 150:
            raise serializers.ValidationError("Name cannot exceed 150 characters.")
        return trimmed

    def validate_email(self, value):
        normalized = value.lower().strip()
        user = self.instance
        if user and User.objects.filter(email__iexact=normalized).exclude(pk=user.pk).exists():
            raise serializers.ValidationError("An account with this email address already exists.")
        return normalized

    def validate_phone_number(self, value):
        if value:
            trimmed = value.strip()
            if len(trimmed) > 30:
                raise serializers.ValidationError("Phone number cannot exceed 30 characters.")
            return trimmed
        return ""

    def validate_profile_metadata(self, value):
        if value is not None and not isinstance(value, dict):
            raise serializers.ValidationError("Profile metadata must be a valid JSON object/dictionary.")
        return value

    def update(self, instance, validated_data):
        # Handle full name
        if 'name' in validated_data:
            full_name = validated_data.pop('name').strip()
            parts = full_name.split(' ', 1)
            instance.first_name = parts[0]
            instance.last_name = parts[1] if len(parts) > 1 else ''

        if 'first_name' in validated_data:
            instance.first_name = validated_data['first_name'].strip()

        if 'last_name' in validated_data:
            instance.last_name = validated_data['last_name'].strip()

        if 'email' in validated_data:
            instance.email = validated_data['email']

        if 'phone_number' in validated_data:
            instance.phone_number = validated_data['phone_number']

        if 'profile_metadata' in validated_data:
            meta = instance.profile_metadata or {}
            new_meta = validated_data['profile_metadata']
            if isinstance(new_meta, dict):
                meta.update(new_meta)
                instance.profile_metadata = meta

        # Security check: Ensure role, id, password, is_staff, is_superuser cannot be mutated
        instance.save()
        return instance
