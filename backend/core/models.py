"""
Social Assistant Platform - Database Models
Week 2: Database Design and Implementation
Normalized to 3NF with strict relational integrity and indexing.
"""

from django.contrib.auth.models import AbstractUser
from django.db import models


# ==============================================================================
# 1. USER MANAGEMENT ENTITY
# ==============================================================================
class User(AbstractUser):
    """
    Core User entity supporting Role-Based Access Control (RBAC).
    Supported Roles: Parent, Teacher/Specialist, Administrator.
    """
    class Role(models.TextChoices):
        PARENT = 'PARENT', 'Parent'
        SPECIALIST = 'SPECIALIST', 'Teacher / Specialist'
        ADMINISTRATOR = 'ADMINISTRATOR', 'Administrator'

    email = models.EmailField(unique=True, db_index=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.PARENT,
        db_index=True,
        help_text="System authorization role"
    )
    phone_number = models.CharField(max_length=30, blank=True, null=True)
    profile_metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Flexible metadata (e.g. specialization, clinic affiliation, contact preferences)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Use email as primary login identity
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_role_display()})"


# ==============================================================================
# 2. CHILD ENTITY
# ==============================================================================
class Child(models.Model):
    """
    Child profile entity associated with a parent (Parent -> Children: 1-to-Many).
    """
    class DiagnosisLevel(models.TextChoices):
        LEVEL_1 = 'LEVEL_1', 'Level 1 - Requiring Support'
        LEVEL_2 = 'LEVEL_2', 'Level 2 - Requiring Substantial Support'
        LEVEL_3 = 'LEVEL_3', 'Level 3 - Requiring Very Substantial Support'
        EVALUATION = 'EVALUATION', 'Under Clinical Evaluation'
        OTHER = 'OTHER', 'Other / Unspecified'

    class RelationshipType(models.TextChoices):
        MOTHER = 'MOTHER', 'Mother'
        FATHER = 'FATHER', 'Father'
        GUARDIAN = 'GUARDIAN', 'Legal Guardian'
        OTHER = 'OTHER', 'Other / Caregiver'

    parent = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='children',
        limit_choices_to={'role': User.Role.PARENT},
        db_index=True,
        help_text="Parent who manages this child's profile"
    )
    name = models.CharField(max_length=150)
    date_of_birth = models.DateField()
    diagnosis_info = models.CharField(
        max_length=40,
        choices=DiagnosisLevel.choices,
        default=DiagnosisLevel.LEVEL_1,
        help_text="ASD diagnostic classification"
    )
    relationship = models.CharField(
        max_length=30,
        choices=RelationshipType.choices,
        default=RelationshipType.MOTHER,
        blank=True,
        help_text="Parent relationship to the child (e.g. Mother, Father, Guardian)"
    )
    developmental_level = models.CharField(
        max_length=255,
        help_text="Developmental summary (e.g. Non-verbal, emerging speech, motor delays)"
    )
    sensory_notes = models.TextField(
        blank=True,
        help_text="Sensory triggers (e.g. loud sounds, bright lights) and calming preferences"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def age(self):
        """Calculates child's current age in whole years."""
        from datetime import date
        today = date.today()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )

    class Meta:
        verbose_name = 'Child'
        verbose_name_plural = 'Children'
        ordering = ['name']
        unique_together = ('parent', 'name')
        indexes = [
            models.Index(fields=['parent']),
            models.Index(fields=['parent', 'name']),
        ]

    def __str__(self):
        return f"{self.name} (Parent: {self.parent.email})"


# ==============================================================================
# 3. SPECIALIST AUTHORIZATION ASSIGNMENT
# ==============================================================================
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

    def __str__(self):
        status = "Approved" if self.is_approved else "Pending"
        return f"{self.specialist.get_full_name()} -> {self.child.name} [{status}]"


# ==============================================================================
# 4. ACTIVITY LIBRARY ENTITY
# ==============================================================================
class Activity(models.Model):
    """
    Catalog of developmental, sensory, and behavioral exercises.
    """
    class Category(models.TextChoices):
        COMMUNICATION = 'COMMUNICATION', 'Communication & Language'
        SOCIAL = 'SOCIAL', 'Social Interaction'
        MOTOR = 'MOTOR', 'Motor Skills'
        SENSORY = 'SENSORY', 'Sensory Regulation'
        COGNITIVE = 'COGNITIVE', 'Cognitive & Problem Solving'
        DAILY_LIVING = 'DAILY_LIVING', 'Daily Living Routines'

    class Difficulty(models.TextChoices):
        EASY = 'EASY', 'Easy / Beginner'
        MEDIUM = 'MEDIUM', 'Medium / Intermediate'
        HARD = 'HARD', 'Hard / Advanced'

    title = models.CharField(max_length=255)
    category = models.CharField(max_length=40, choices=Category.choices, db_index=True)
    description = models.TextField(help_text="Step-by-step instructions for parent/teacher")
    difficulty = models.CharField(max_length=20, choices=Difficulty.choices, default=Difficulty.EASY)
    learning_objectives = models.TextField(help_text="Targeted developmental milestones or skills")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Activity'
        verbose_name_plural = 'Activities'
        ordering = ['category', 'title']

    def __str__(self):
        return f"{self.title} [{self.get_category_display()} - {self.difficulty}]"


# ==============================================================================
# 5. ACTIVITY LOG ENTITY (M:N RESOLUTION)
# ==============================================================================
class ActivityLog(models.Model):
    """
    Connects Children with Activities, recording assignment and completion history.
    """
    class AssignmentStatus(models.TextChoices):
        ASSIGNED = 'ASSIGNED', 'Assigned'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'
        SKIPPED = 'SKIPPED', 'Skipped'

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
        max_length=20,
        choices=AssignmentStatus.choices,
        default=AssignmentStatus.ASSIGNED
    )
    completion_status = models.BooleanField(
        default=False,
        help_text="True when parent or teacher confirms activity finished"
    )
    score = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        help_text="Score or rating (e.g. 1-5 stars or 0-100% mastery)"
    )
    notes = models.TextField(blank=True, help_text="Observations, adaptations, or child engagement notes")
    assigned_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        verbose_name = 'Activity Log'
        verbose_name_plural = 'Activity Logs'
        ordering = ['-assigned_at']
        indexes = [
            models.Index(fields=['child']),
            models.Index(fields=['completed_at']),
            models.Index(fields=['child', 'activity']),
        ]

    def __str__(self):
        return f"{self.child.name} - {self.activity.title} ({self.assignment_status})"


# ==============================================================================
# 6. BEHAVIOR LOG ENTITY
# ==============================================================================
class BehaviorLog(models.Model):
    """
    Observations of specific behaviors, sensory episodes, or meltdowns.
    """
    class BehaviorType(models.TextChoices):
        MELTDOWN = 'MELTDOWN', 'Meltdown'
        TANTRUM = 'TANTRUM', 'Tantrum'
        SENSORY_OVERLOAD = 'SENSORY_OVERLOAD', 'Sensory Overload'
        STIMMING = 'STIMMING', 'Repetitive Stimming'
        ELOPEMENT = 'ELOPEMENT', 'Elopement / Wandering'
        AGGRESSION = 'AGGRESSION', 'Aggression (Self or Others)'
        POSITIVE_ENGAGEMENT = 'POSITIVE_ENGAGEMENT', 'Positive Engagement'
        OTHER = 'OTHER', 'Other Behavior'

    child = models.ForeignKey(
        Child,
        on_delete=models.CASCADE,
        related_name='behavior_logs',
        db_index=True
    )
    behavior_type = models.CharField(
        max_length=40,
        choices=BehaviorType.choices,
        default=BehaviorType.OTHER
    )
    observation = models.CharField(max_length=255, help_text="Short title or summary")
    event_description = models.TextField(help_text="Detailed description of what happened")
    trigger_description = models.TextField(
        blank=True,
        help_text="Identified antecedent/trigger (e.g. loud bell, routine shift)"
    )
    intensity = models.PositiveSmallIntegerField(
        help_text="Intensity rating from 1 (Mild) to 5 (Severe)"
    )
    intervention_used = models.TextField(
        blank=True,
        help_text="Calming strategy, deep pressure, or sensory item used"
    )
    timestamp = models.DateTimeField(
        db_index=True,
        help_text="Date and time when the observation occurred"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Behavior Log'
        verbose_name_plural = 'Behavior Logs'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['child']),
            models.Index(fields=['timestamp']),
            models.Index(fields=['child', 'timestamp']),
        ]

    def __str__(self):
        return f"{self.child.name} - {self.get_behavior_type_display()} (Intensity: {self.intensity}/5)"


# ==============================================================================
# 7. AI INTERACTION ENTITY
# ==============================================================================
class AIInteraction(models.Model):
    """
    Audit log of parent conversations with the AI Assistant.
    """
    parent = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='ai_interactions',
        limit_choices_to={'role': User.Role.PARENT},
        db_index=True
    )
    child = models.ForeignKey(
        Child,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ai_consultations',
        help_text="Optional child context associated with the query"
    )
    parent_query = models.TextField(help_text="Question or behavioral dilemma submitted by parent")
    ai_response = models.TextField(help_text="Educational response generated by the AI model")
    child_context_snapshot = models.JSONField(
        default=dict,
        blank=True,
        help_text="Sanitized developmental context provided during prompt construction"
    )
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = 'AI Interaction'
        verbose_name_plural = 'AI Interactions'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['parent']),
            models.Index(fields=['timestamp']),
        ]

    def __str__(self):
        child_ref = f" regarding {self.child.name}" if self.child else ""
        return f"AI Query by {self.parent.email}{child_ref} at {self.timestamp:%Y-%m-%d %H:%M}"


# ==============================================================================
# 8. PROGRESS REPORT ENTITY
# ==============================================================================
class Report(models.Model):
    """
    Synthesized periodic progress report for a child.
    """
    child = models.ForeignKey(
        Child,
        on_delete=models.CASCADE,
        related_name='reports',
        db_index=True
    )
    reporting_period = models.CharField(
        max_length=150,
        help_text="e.g. 'Week 40: Oct 1 - Oct 7, 2026' or 'Monthly Summary: September 2026'"
    )
    report_content = models.TextField(
        help_text="Generated narrative summary, progress highlights, and suggested next steps"
    )
    summary_metrics = models.JSONField(
        default=dict,
        blank=True,
        help_text="Aggregated statistics (e.g. activities completed, behavior frequency trend)"
    )
    generated_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = 'Progress Report'
        verbose_name_plural = 'Progress Reports'
        ordering = ['-generated_at']
        indexes = [
            models.Index(fields=['child']),
            models.Index(fields=['generated_at']),
        ]

    def __str__(self):
        return f"{self.child.name} - Report ({self.reporting_period})"


# ==============================================================================
# 9. COMMUNITY FORUM ENTITIES
# ==============================================================================
class CommunityPost(models.Model):
    """
    Peer support community post.
    """
    class ModerationStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending Review'
        APPROVED = 'APPROVED', 'Approved'
        FLAGGED = 'FLAGGED', 'Flagged for Review'
        REJECTED = 'REJECTED', 'Rejected'

    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='community_posts',
        db_index=True
    )
    category = models.CharField(
        max_length=100,
        db_index=True,
        help_text="e.g. Daily Routines, Sensory Strategies, School Transition"
    )
    title = models.CharField(max_length=255)
    content = models.TextField()
    moderation_status = models.CharField(
        max_length=20,
        choices=ModerationStatus.choices,
        default=ModerationStatus.APPROVED,
        db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Community Post'
        verbose_name_plural = 'Community Posts'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} by {self.author.username} ({self.moderation_status})"


class CommunityComment(models.Model):
    """
    Reply to a community discussion post.
    """
    post = models.ForeignKey(
        CommunityPost,
        on_delete=models.CASCADE,
        related_name='comments',
        db_index=True
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='community_comments'
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Community Comment'
        verbose_name_plural = 'Community Comments'
        ordering = ['created_at']

    def __str__(self):
        return f"Reply by {self.author.username} on '{self.post.title}'"


# ==============================================================================
# 10. USER LOGIN AUDIT LOG (تسجيل الدخول في الداتا بيس)
# ==============================================================================
class LoginLog(models.Model):
    """
    Audit log of successful user logins recorded directly in the database.
    Directly satisfies doctor requirement: 'تسجيل الدخول يشتغل ويتسجل في الداتا بيس'
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='login_logs',
        db_index=True,
        help_text="User who successfully authenticated"
    )
    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True,
        help_text="Client IP address recorded during login"
    )
    user_agent = models.CharField(
        max_length=255,
        blank=True,
        help_text="Browser/client user-agent signature"
    )
    status = models.CharField(
        max_length=40,
        default='SUCCESS',
        help_text="Status of the authentication event (e.g. SUCCESS, REGISTERED_AND_LOGGED_IN)"
    )
    login_timestamp = models.DateTimeField(
        auto_now_add=True,
        db_index=True,
        help_text="Exact date and time when login occurred"
    )

    class Meta:
        verbose_name = 'Login Log'
        verbose_name_plural = 'Login Logs'
        ordering = ['-login_timestamp']
        indexes = [
            models.Index(fields=['user', 'login_timestamp']),
        ]

    def __str__(self):
        return f"Login: {self.user.email} at {self.login_timestamp:%Y-%m-%d %H:%M:%S} [{self.status}]"

