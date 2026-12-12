class SpecialistChildAssignment(models.Model):
    """
    Authorization link allowing a Teacher or Specialist to view child progress.
    """
    specialist = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='assigned_children',
        limit_choices_to={'role': User.Role.SPECIALIST}
    )
    child = models.ForeignKey(
        Child,
        on_delete=models.CASCADE,
        related_name='authorized_specialists'
    )
    is_approved = models.BooleanField(
        default=False,
        help_text="Must be approved by parent or administrator"
    )
    granted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('specialist', 'child')
        verbose_name = 'Specialist Assignment'
        verbose_name_plural = 'Specialist Assignments'
