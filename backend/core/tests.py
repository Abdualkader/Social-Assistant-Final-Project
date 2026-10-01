"""
Database Model & Integrity Tests
Week 2: Database Design and Implementation
Verifies 3NF schema, relationships, cascades, indexes, and constraints.
"""

from datetime import date, datetime, timezone
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.db.utils import IntegrityError
from core.models import (
    Child,
    SpecialistChildAssignment,
    Activity,
    ActivityLog,
    BehaviorLog,
    AIInteraction,
    Report,
    CommunityPost,
    CommunityComment
)

User = get_user_model()


class DatabaseSchemaTests(TestCase):
    def setUp(self):
        # Create base users
        self.parent = User.objects.create_user(
            username='test_parent',
            email='parent@test.com',
            password='TestPassword123!',
            first_name='Amina',
            last_name='Salem',
            role=User.Role.PARENT
        )

        self.specialist = User.objects.create_user(
            username='test_specialist',
            email='specialist@test.com',
            password='TestPassword123!',
            first_name='Dr. Omar',
            last_name='Faruq',
            role=User.Role.SPECIALIST
        )

        self.admin = User.objects.create_user(
            username='test_admin',
            email='admin@test.com',
            password='TestPassword123!',
            first_name='System',
            last_name='Admin',
            role=User.Role.ADMINISTRATOR,
            is_staff=True
        )

        # Create child
        self.child = Child.objects.create(
            parent=self.parent,
            name='Yousef',
            date_of_birth=date(2018, 5, 20),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Moderate speech delay',
            sensory_notes='Sensitive to bright lights'
        )

        # Create activity
        self.activity = Activity.objects.create(
            title='Sensory Regulation Breathing',
            category=Activity.Category.SENSORY,
            description='Slow belly breathing using feather prop.',
            difficulty=Activity.Difficulty.EASY,
            learning_objectives='Lower heart rate during anxiety.'
        )

    def test_user_roles_and_credentials(self):
        """Test User roles and secure password hashing."""
        self.assertEqual(self.parent.role, User.Role.PARENT)
        self.assertEqual(self.specialist.role, User.Role.SPECIALIST)
        self.assertEqual(self.admin.role, User.Role.ADMINISTRATOR)
        self.assertTrue(self.parent.check_password('TestPassword123!'))
        self.assertFalse(self.parent.check_password('WrongPassword'))

    def test_parent_child_relationship(self):
        """Test 1:N relationship from Parent to Children."""
        child_two = Child.objects.create(
            parent=self.parent,
            name='Maya',
            date_of_birth=date(2020, 2, 14),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Age appropriate vocabulary'
        )
        parent_children = self.parent.children.all()
        self.assertEqual(parent_children.count(), 2)
        self.assertIn(self.child, parent_children)
        self.assertIn(child_two, parent_children)

    def test_specialist_assignment_uniqueness(self):
        """Test specialist assignment to child and unique constraint."""
        assignment = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child,
            is_approved=True
        )
        self.assertTrue(assignment.is_approved)

        # Duplicate assignment should raise IntegrityError
        with self.assertRaises(IntegrityError):
            SpecialistChildAssignment.objects.create(
                specialist=self.specialist,
                child=self.child
            )

    def test_activity_log_mn_resolution(self):
        """Test ActivityLog resolving M:N relationship between Child and Activity."""
        log = ActivityLog.objects.create(
            child=self.child,
            activity=self.activity,
            assigned_by=self.parent,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=95,
            notes='Engaged with full attention for 10 minutes.',
            completed_at=datetime.now(timezone.utc)
        )
        self.assertEqual(self.child.activity_logs.count(), 1)
        self.assertEqual(self.activity.activity_logs.count(), 1)
        self.assertEqual(log.score, 95)
        self.assertTrue(log.completion_status)

    def test_behavior_log_creation(self):
        """Test BehaviorLog creation with intensity scale."""
        b_log = BehaviorLog.objects.create(
            child=self.child,
            behavior_type=BehaviorLog.BehaviorType.MELTDOWN,
            observation='Floor crying and screaming',
            event_description='Triggered by vacuum sound.',
            trigger_description='Vacuum turned on in living room.',
            intensity=4,
            intervention_used='Deep lap pressure with weighted blanket.',
            timestamp=datetime.now(timezone.utc)
        )
        self.assertEqual(self.child.behavior_logs.count(), 1)
        self.assertEqual(b_log.intensity, 4)

    def test_ai_interaction_audit(self):
        """Test AIInteraction model with parent foreign key and context snapshot."""
        interaction = AIInteraction.objects.create(
            parent=self.parent,
            child=self.child,
            parent_query='How to prepare child for haircut visit?',
            ai_response='Use a social story with pictures of clippers and barber cape.',
            child_context_snapshot={'age': 8, 'sensory_triggers': 'Hair clippers buzzing'}
        )
        self.assertEqual(self.parent.ai_interactions.count(), 1)
        self.assertEqual(interaction.child.name, 'Yousef')

    def test_progress_report_creation(self):
        """Test Report entity creation and JSON metrics storage."""
        report = Report.objects.create(
            child=self.child,
            reporting_period='October 2026 - Week 1',
            report_content='Child showed remarkable calm behavior during visual routines.',
            summary_metrics={'completed_count': 5, 'avg_score': 92.0}
        )
        self.assertEqual(self.child.reports.count(), 1)
        self.assertEqual(report.summary_metrics['completed_count'], 5)

    def test_community_post_and_comments(self):
        """Test CommunityPost and nested CommunityComment."""
        post = CommunityPost.objects.create(
            author=self.parent,
            category='Sensory Routines',
            title='What sensory brushes do you recommend?',
            content='Looking for soft therapy brushes for tactile desensitization.',
            moderation_status=CommunityPost.ModerationStatus.APPROVED
        )

        comment = CommunityComment.objects.create(
            post=post,
            author=self.specialist,
            content='The Wilbarger Therapressure brush is widely utilized by therapists.'
        )

        self.assertEqual(post.comments.count(), 1)
        self.assertEqual(comment.author.email, 'specialist@test.com')

    def test_cascade_delete_integrity(self):
        """Test that deleting a parent safely cascades to their children and logs."""
        parent_id = self.parent.id
        child_id = self.child.id
        
        # Add a behavior log
        BehaviorLog.objects.create(
            child=self.child,
            behavior_type=BehaviorLog.BehaviorType.OTHER,
            observation='General observation',
            event_description='Details',
            intensity=1,
            timestamp=datetime.now(timezone.utc)
        )

        self.parent.delete()

        # Child and associated logs should be cascaded
        self.assertFalse(Child.objects.filter(id=child_id).exists())
        self.assertFalse(BehaviorLog.objects.filter(child_id=child_id).exists())
