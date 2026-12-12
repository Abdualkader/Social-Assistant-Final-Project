    def validate_score(self, value):
        if value is not None and (value < 0 or value > 100):
            raise serializers.ValidationError("Score must be an integer between 0 and 100 percent.")
        return value


class ActivityAssignmentCreateSerializer(serializers.Serializer):
    """
    Validates payload when assigning an activity to a child.
    """
    child_id = serializers.IntegerField(required=True)
    activity_id = serializers.IntegerField(required=True)
    notes = serializers.CharField(required=False, allow_blank=True, default='')


class ActivityCompletionSerializer(serializers.Serializer):
    """
    Validates payload when marking an assigned activity as completed.
    """
    score = serializers.IntegerField(required=False, allow_null=True, min_value=0, max_value=100)
    notes = serializers.CharField(required=False, allow_blank=True)
    assignment_status = serializers.ChoiceField(
        choices=ActivityLog.AssignmentStatus.choices,
        default=ActivityLog.AssignmentStatus.COMPLETED
    )
