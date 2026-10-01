"""
Activity Business Service Layer
"""

from django.shortcuts import get_object_or_404
from core.models import Activity


class ActivityService:
    @staticmethod
    def get_activities(category=None, difficulty=None):
        """
        Retrieves catalog activities with optional category and difficulty filters.
        """
        queryset = Activity.objects.all()
        if category:
            queryset = queryset.filter(category__iexact=category)
        if difficulty:
            queryset = queryset.filter(difficulty__iexact=difficulty)
        return queryset

    @staticmethod
    def get_activity_by_id(activity_id):
        """
        Retrieves a single activity by primary key.
        """
        return get_object_or_404(Activity, pk=activity_id)

    @staticmethod
    def create_activity(validated_data):
        """
        Creates a new developmental activity record.
        """
        return Activity.objects.create(**validated_data)
