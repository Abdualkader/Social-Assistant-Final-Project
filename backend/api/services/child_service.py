"""
Child Business Service Layer
Separates business logic, query optimization, and RBAC authorization from API views.
"""

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied
from core.models import Child, User, SpecialistChildAssignment


class ChildService:
    @staticmethod
    def get_children(user, parent_id=None):
        """
        Retrieves children scoped to user's role:
        - Administrator: All children (optionally filtered by parent_id)
        - Parent: Only their own children
        - Specialist: Only children assigned to them with approval
        """
        if not user or not user.is_authenticated:
            return Child.objects.none()

        if user.role == User.Role.ADMINISTRATOR or user.is_staff or user.is_superuser:
            queryset = Child.objects.select_related('parent').all()
            if parent_id:
                queryset = queryset.filter(parent_id=parent_id)
            return queryset

        if user.role == User.Role.PARENT:
            return Child.objects.filter(parent=user).select_related('parent')

        if user.role == User.Role.SPECIALIST:
            return Child.objects.filter(
                authorized_specialists__specialist=user,
                authorized_specialists__is_approved=True
            ).select_related('parent').distinct()

        return Child.objects.none()

    @staticmethod
    def get_child_by_id(child_id, user):
        """
        Retrieves a single child by primary key and verifies RBAC access rights.
        Raises PermissionDenied if user has no authorization for this child.
        """
        child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)

        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")

        # Administrator has universal access
        if user.role == User.Role.ADMINISTRATOR or user.is_staff or user.is_superuser:
            return child

        # Parent can only view their own child
        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You do not have permission to access another parent's child profile.")
            return child

        # Specialist can only view assigned child
        if user.role == User.Role.SPECIALIST:
            has_assignment = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not has_assignment:
                raise PermissionDenied("You are not authorized to access this child's profile.")
            return child

        raise PermissionDenied("You do not have permission to access this child.")

    @staticmethod
    def create_child(validated_data, user):
        """
        Creates a new child profile under RBAC rules:
        - Parents can only create children for themselves (parent is forced to user).
        - Administrators can specify any parent.
        - Specialists cannot create child profiles.
        """
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication required to create a child profile.")

        if user.role == User.Role.SPECIALIST:
            raise PermissionDenied("Specialists and teachers cannot create child profiles.")

        if user.role == User.Role.PARENT:
            # Force parent to the authenticated user to prevent ID tampering
            validated_data['parent'] = user
        elif user.role == User.Role.ADMINISTRATOR or user.is_staff:
            if 'parent' not in validated_data:
                first_parent = User.objects.filter(role=User.Role.PARENT).first()
                if not first_parent:
                    raise ValueError("No parent user available in database to assign child profile.")
                validated_data['parent'] = first_parent

        return Child.objects.create(**validated_data)
