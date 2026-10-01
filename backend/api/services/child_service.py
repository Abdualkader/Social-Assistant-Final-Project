"""
Child Business Service Layer
Separates business logic and query optimization from API views.
"""

from django.shortcuts import get_object_or_404
from core.models import Child, User


class ChildService:
    @staticmethod
    def get_children(parent_id=None):
        """
        Retrieves children with optimized parent lookups.
        """
        queryset = Child.objects.select_related('parent').all()
        if parent_id:
            queryset = queryset.filter(parent_id=parent_id)
        return queryset

    @staticmethod
    def get_child_by_id(child_id):
        """
        Retrieves a single child by primary key.
        """
        return get_object_or_404(Child.objects.select_related('parent'), pk=child_id)

    @staticmethod
    def create_child(validated_data, default_parent=None):
        """
        Encapsulates child creation with parent assignment fallback in development.
        """
        if 'parent' not in validated_data and default_parent:
            validated_data['parent'] = default_parent
        elif 'parent' not in validated_data:
            # Fallback to first available parent in dev database
            first_parent = User.objects.filter(role=User.Role.PARENT).first()
            if not first_parent:
                raise ValueError("No parent user available in database to assign child profile.")
            validated_data['parent'] = first_parent

        return Child.objects.create(**validated_data)
