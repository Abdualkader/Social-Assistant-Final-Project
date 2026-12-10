    child = models.ForeignKey(
        Child,
        on_delete=models.CASCADE,
        related_name='activity_logs',
        db_index=True
    )
    activity = models.ForeignKey(
        Activity,
        on_delete=models.CASCADE,
        related_name='activity_logs',
        db_index=True
    )
    assigned_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_activity_logs',
        help_text="Parent or Specialist who assigned the activity"
    )
    assignment_status = models.CharField(
