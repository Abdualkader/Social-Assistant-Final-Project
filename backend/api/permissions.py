"""
Social Assistant Platform - Role-Based Access Control (RBAC) Permissions
Defines granular permission classes enforcing role boundaries and data isolation.
"""

from rest_framework import permissions
from core.models import User, Child, SpecialistChildAssignment


class IsParent(permissions.BasePermission):
    """
    Allows access only to authenticated users with the PARENT role.
    """
    message = "Access restricted to parents only."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == User.Role.PARENT
        )


class IsSpecialist(permissions.BasePermission):
    """
    Allows access only to authenticated users with the SPECIALIST role.
    """
    message = "Access restricted to teachers and specialists only."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == User.Role.SPECIALIST
        )


class IsAdminUserRole(permissions.BasePermission):
    """
    Allows access only to authenticated users with the ADMINISTRATOR role or staff/superuser.
    """
    message = "Access restricted to platform administrators only."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == User.Role.ADMINISTRATOR or request.user.is_staff or request.user.is_superuser)
        )


class IsParentOrSpecialist(permissions.BasePermission):
    """
    Allows access to Parents, Specialists, or Administrators.
    """
    message = "Access restricted to parents or authorized specialists."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in [User.Role.PARENT, User.Role.SPECIALIST, User.Role.ADMINISTRATOR] or request.user.is_staff


class CanAccessChild(permissions.BasePermission):
    """
    Object-level permission ensuring users can only access children they are authorized for:
    - Administrator: Full access to any child
    - Parent: Access only to their own children (child.parent == request.user)
    - Specialist: Access only to children with an approved SpecialistChildAssignment
    """
    message = "You do not have permission to access this child's information."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated):
            return False

        # Administrators have universal access
        if user.role == User.Role.ADMINISTRATOR or user.is_staff or user.is_superuser:
            return True

        # Resolve child object
        child = obj if isinstance(obj, Child) else getattr(obj, 'child', None)
        if not child:
            return False

        # If safe methods (GET, HEAD, OPTIONS)
        if request.method in permissions.SAFE_METHODS:
            # Parent owns child
            if user.role == User.Role.PARENT and child.parent_id == user.id:
                return True
            # Specialist has approved assignment
            if user.role == User.Role.SPECIALIST:
                return SpecialistChildAssignment.objects.filter(
                    specialist=user,
                    child=child,
                    is_approved=True
                ).exists()
            return False

        # For state-modifying actions (PUT, PATCH, DELETE) on Child profile:
        # Only the owning parent or Admin can modify/delete child profile
        if isinstance(obj, Child):
            return user.role == User.Role.PARENT and child.parent_id == user.id

        # For logs (BehaviorLog, ActivityLog), parent or authorized specialist can create/modify
        if user.role == User.Role.PARENT and child.parent_id == user.id:
            return True

        if user.role == User.Role.SPECIALIST:
            return SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()

        return False
