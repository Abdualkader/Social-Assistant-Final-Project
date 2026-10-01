"""
Behavior Log Business Service Layer
"""

from core.models import BehaviorLog


class BehaviorService:
    @staticmethod
    def get_behavior_logs(child_id=None, min_intensity=None, behavior_type=None):
        """
        Retrieves behavior observations with relational optimization.
        """
        queryset = BehaviorLog.objects.select_related('child').all()
        if child_id:
            queryset = queryset.filter(child_id=child_id)
        if min_intensity:
            queryset = queryset.filter(intensity__gte=min_intensity)
        if behavior_type:
            queryset = queryset.filter(behavior_type__iexact=behavior_type)
        return queryset

    @staticmethod
    def create_behavior_log(validated_data):
        """
        Creates a new behavior observation log.
        """
        return BehaviorLog.objects.create(**validated_data)
