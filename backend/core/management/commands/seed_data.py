"""
Django Management Command: seed_data
Populates the database with realistic, fictional development data for testing:
- 1 Administrator, 1 Parent, 1 Teacher/Specialist
- 2 Children linked to the parent
- 1 Specialist Authorization assignment
- 5 Sensory & developmental activities
- 3 Activity Logs (resolving M:N relationship)
- 3 Behavior observation logs with varying intensities
- 1 AI Assistant interaction audit log
- 1 Progress report with summary metrics
- 1 Community discussion post with specialist reply
"""

from datetime import date, datetime, timedelta, timezone
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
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


class Command(BaseCommand):
    help = 'Seeds the database with fictional development data for Week 2 evaluation'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing development data before seeding',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options['clear']:
            self.stdout.write(self.style.WARNING('Clearing existing database records...'))
            CommunityComment.objects.all().delete()
            CommunityPost.objects.all().delete()
            Report.objects.all().delete()
            AIInteraction.objects.all().delete()
            BehaviorLog.objects.all().delete()
            ActivityLog.objects.all().delete()
            Activity.objects.all().delete()
            SpecialistChildAssignment.objects.all().delete()
            Child.objects.all().delete()
            User.objects.filter(is_superuser=False).delete()

        self.stdout.write(self.style.MIGRATE_HEADING('Starting database seeding...'))

        # ----------------------------------------------------------------------
        # 1. USERS
        # ----------------------------------------------------------------------
        # Administrator
        admin_user, created = User.objects.get_or_create(
            email='admin@socialassistant.org',
            defaults={
                'username': 'admin',
                'first_name': 'System',
                'last_name': 'Administrator',
                'role': User.Role.ADMINISTRATOR,
                'is_staff': True,
                'is_superuser': True,
            }
        )
        if created:
            admin_user.set_password('AdminPassword123!')
            admin_user.save()
            self.stdout.write(f'  Created Admin: {admin_user.email}')

        # Parent
        parent_user, created = User.objects.get_or_create(
            email='sarah.parent@example.com',
            defaults={
                'username': 'sarah_p',
                'first_name': 'Sarah',
                'last_name': 'Al-Mansoor',
                'role': User.Role.PARENT,
                'phone_number': '+966501234567',
                'profile_metadata': {
                    'preferred_language': 'en',
                    'support_group': 'Riyadh ASD Family Circle',
                    'contact_preference': 'email'
                }
            }
        )
        if created:
            parent_user.set_password('ParentPassword123!')
            parent_user.save()
            self.stdout.write(f'  Created Parent: {parent_user.email}')

        # Teacher / Specialist
        specialist_user, created = User.objects.get_or_create(
            email='dr.khalid@example.com',
            defaults={
                'username': 'dr_khalid',
                'first_name': 'Dr. Khalid',
                'last_name': 'Al-Ghamdi',
                'role': User.Role.SPECIALIST,
                'phone_number': '+966509876543',
                'profile_metadata': {
                    'specialization': 'Pediatric Behavioral Therapy & Sensory Integration',
                    'license_number': 'KSA-MED-84920',
                    'clinic': 'Center for Child Development & Early Intervention'
                }
            }
        )
        if created:
            specialist_user.set_password('SpecialistPassword123!')
            specialist_user.save()
            self.stdout.write(f'  Created Specialist: {specialist_user.email}')

        # ----------------------------------------------------------------------
        # 2. CHILDREN (Parent -> Children)
        # ----------------------------------------------------------------------
        child_rayan, created = Child.objects.get_or_create(
            parent=parent_user,
            name='Rayan',
            defaults={
                'date_of_birth': date(2019, 4, 12),
                'diagnosis_info': Child.DiagnosisLevel.LEVEL_2,
                'developmental_level': 'Emerging verbal speech (2-3 word sentences), sensory processing sensitivity',
                'sensory_notes': 'Sensitive to sudden loud sounds (blenders, vacuum). Enjoys deep lap pressure, swinging, and soft blue nightlight.'
            }
        )
        if created:
            self.stdout.write(f'  Created Child: {child_rayan.name} (Parent: {parent_user.email})')

        child_lina, created = Child.objects.get_or_create(
            parent=parent_user,
            name='Lina',
            defaults={
                'date_of_birth': date(2021, 8, 25),
                'diagnosis_info': Child.DiagnosisLevel.LEVEL_1,
                'developmental_level': 'Conversational vocabulary; difficulty with social turn-taking and abrupt routine shifts',
                'sensory_notes': 'Tactile seeker (loves playdough, water play). Responsive to visual countdown timers.'
            }
        )
        if created:
            self.stdout.write(f'  Created Child: {child_lina.name} (Parent: {parent_user.email})')

        # ----------------------------------------------------------------------
        # 3. SPECIALIST ASSIGNMENT
        # ----------------------------------------------------------------------
        assignment, _ = SpecialistChildAssignment.objects.get_or_create(
            specialist=specialist_user,
            child=child_rayan,
            defaults={'is_approved': True}
        )
        self.stdout.write(f'  Linked Specialist {specialist_user.email} -> Child {child_rayan.name}')

        # ----------------------------------------------------------------------
        # 4. ACTIVITIES CATALOG
        # ----------------------------------------------------------------------
        activities_data = [
            {
                'title': 'Sensory Calming Corner with Deep Pressure',
                'category': Activity.Category.SENSORY,
                'difficulty': Activity.Difficulty.EASY,
                'description': 'Guide child to a designated calming quiet corner with dim lighting, weighted lap pad, and visual sensory liquid timer for 10-15 minutes.',
                'learning_objectives': 'Emotional self-regulation, body awareness, reducing sensory overload triggers.'
            },
            {
                'title': 'Visual Turn-Taking Card Matching Game',
                'category': Activity.Category.SOCIAL,
                'difficulty': Activity.Difficulty.MEDIUM,
                'description': 'Play a simple matching card game with 4 pairs using an overt "My Turn / Your Turn" visual cue paddle.',
                'learning_objectives': 'Reciprocal turn-taking, sustained joint attention, peer social tolerance.'
            },
            {
                'title': 'PECS / Visual Symbol Request Routine',
                'category': Activity.Category.COMMUNICATION,
                'difficulty': Activity.Difficulty.EASY,
                'description': 'Encourage child to select a picture exchange communication card (e.g. snack, bubble toy) and hand it to parent to communicate intent.',
                'learning_objectives': 'Functional spontaneous communication, intentional signaling, lowering frustration.'
            },
            {
                'title': 'Fine Motor Button & Bead Threading',
                'category': Activity.Category.MOTOR,
                'difficulty': Activity.Difficulty.MEDIUM,
                'description': 'Thread 8 large wooden colored beads onto a firm lace while counting each bead aloud.',
                'learning_objectives': 'Bilateral hand-eye coordination, fine pincer grasp, focused visual persistence.'
            },
            {
                'title': 'Visual Routine: Step-by-Step Handwashing',
                'category': Activity.Category.DAILY_LIVING,
                'difficulty': Activity.Difficulty.EASY,
                'description': 'Follow a 4-step picture strip placed over the sink: (1) Turn water on, (2) Soap & scrub palms, (3) Rinse, (4) Towel dry.',
                'learning_objectives': 'Daily living independence, sequencing ability, lowering anxiety around water transitions.'
            },
        ]

        activities = []
        for item in activities_data:
            act, _ = Activity.objects.get_or_create(
                title=item['title'],
                defaults=item
            )
            activities.append(act)
        self.stdout.write(f'  Created {len(activities)} developmental activities')

        # ----------------------------------------------------------------------
        # 5. ACTIVITY LOGS (Connecting Children to Activities)
        # ----------------------------------------------------------------------
        now = datetime.now(timezone.utc)
        
        # Log 1: Rayan completed Sensory Calming
        ActivityLog.objects.get_or_create(
            child=child_rayan,
            activity=activities[0],
            defaults={
                'assigned_by': specialist_user,
                'assignment_status': ActivityLog.AssignmentStatus.COMPLETED,
                'completion_status': True,
                'score': 90,
                'notes': 'Rayan sat calmly for 12 minutes with weighted lap pad. Heart rate and breathing visibly steady.',
                'completed_at': now - timedelta(hours=6)
            }
        )

        # Log 2: Rayan completed PECS Communication
        ActivityLog.objects.get_or_create(
            child=child_rayan,
            activity=activities[2],
            defaults={
                'assigned_by': parent_user,
                'assignment_status': ActivityLog.AssignmentStatus.COMPLETED,
                'completion_status': True,
                'score': 85,
                'notes': 'Independently handed the "Apple Juice" symbol card without physical prompting.',
                'completed_at': now - timedelta(hours=2)
            }
        )

        # Log 3: Lina in progress Turn-Taking
        ActivityLog.objects.get_or_create(
            child=child_lina,
            activity=activities[1],
            defaults={
                'assigned_by': parent_user,
                'assignment_status': ActivityLog.AssignmentStatus.IN_PROGRESS,
                'completion_status': False,
                'notes': 'Scheduled for evening sibling play session.',
            }
        )
        self.stdout.write('  Created Activity Logs connecting Children and Activities')

        # ----------------------------------------------------------------------
        # 6. BEHAVIOR LOGS
        # ----------------------------------------------------------------------
        BehaviorLog.objects.get_or_create(
            child=child_rayan,
            observation='Covering ears and vocal distress',
            defaults={
                'behavior_type': BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
                'event_description': 'Rayan covered his ears and began crying when a food processor was turned on in the kitchen.',
                'trigger_description': 'High-decibel, sudden kitchen appliance sound without prior countdown warning.',
                'intensity': 3,
                'intervention_used': 'Immediately fitted noise-canceling headphones and redirected to the quiet corner.',
                'timestamp': now - timedelta(days=1, hours=2)
            }
        )

        BehaviorLog.objects.get_or_create(
            child=child_rayan,
            observation='Focused block sorting engagement',
            defaults={
                'behavior_type': BehaviorLog.BehaviorType.POSITIVE_ENGAGEMENT,
                'event_description': 'Rayan spent 20 minutes arranging colored wooden blocks in perfect descending height order.',
                'trigger_description': 'Quiet room environment following afternoon snack.',
                'intensity': 1,
                'intervention_used': 'Gentle positive verbal acknowledgment without disrupting his focus.',
                'timestamp': now - timedelta(hours=4)
            }
        )

        BehaviorLog.objects.get_or_create(
            child=child_lina,
            observation='Protest during playground departure',
            defaults={
                'behavior_type': BehaviorLog.BehaviorType.TANTRUM,
                'event_description': 'Lina dropped to ground and cried when informed the park trip had concluded.',
                'trigger_description': 'Sudden verbal transition without a 5-minute visual timer warning.',
                'intensity': 2,
                'intervention_used': 'Offered a visual choice board with two favorite car ride audio songs.',
                'timestamp': now - timedelta(days=2)
            }
        )
        self.stdout.write('  Created Behavior Logs with triggers, intensity scales, and interventions')

        # ----------------------------------------------------------------------
        # 7. AI INTERACTION AUDIT
        # ----------------------------------------------------------------------
        AIInteraction.objects.get_or_create(
            parent=parent_user,
            child=child_rayan,
            parent_query='My 7-year-old child covers his ears and panics during sudden appliance noise. What advance de-escalation routine can we build?',
            defaults={
                'ai_response': (
                    "Children with sensory processing sensitivity often experience sharp physical discomfort from unexpected high-decibel motor vibrations.\n\n"
                    "Recommended multi-step routine:\n"
                    "1. Provide a visual 3-minute sand timer warning before starting loud appliances.\n"
                    "2. Proactively place comfortable noise-reducing ear protection on the child.\n"
                    "3. Invite the child to push the appliance power button alongside you to foster agency and control over the sound onset.\n\n"
                    "Disclaimer: This guidance is for educational and supportive purposes only and does not replace professional clinical therapy."
                ),
                'child_context_snapshot': {
                    'age': 7,
                    'diagnosis': 'Level 2 ASD',
                    'primary_triggers': 'High-frequency sudden kitchen appliance noises'
                }
            }
        )
        self.stdout.write('  Created sample AI Interaction record with safety disclaimer')

        # ----------------------------------------------------------------------
        # 8. PROGRESS REPORT
        # ----------------------------------------------------------------------
        Report.objects.get_or_create(
            child=child_rayan,
            reporting_period='September 2026 Monthly Progress Summary',
            defaults={
                'report_content': (
                    "Rayan made commendable progress this month in communication autonomy, reaching an 85% success rate with the PECS picture request routine. "
                    "Sensory distress episodes triggered by household sounds decreased from 4 instances per week to 1 instance following the proactive introduction "
                    "of noise-reduction headphones and visual countdown cues. Continued collaborative therapy with Dr. Khalid is strongly recommended."
                ),
                'summary_metrics': {
                    'period': 'September 2026',
                    'activities_assigned': 18,
                    'activities_completed': 15,
                    'completion_rate_pct': 83.3,
                    'avg_activity_score': 87.5,
                    'behavior_logs_recorded': 6,
                    'avg_incident_intensity': 2.1
                }
            }
        )
        self.stdout.write('  Created sample Child Progress Report')

        # ----------------------------------------------------------------------
        # 9. COMMUNITY FORUM (Post & Comment)
        # ----------------------------------------------------------------------
        post, _ = CommunityPost.objects.get_or_create(
            author=parent_user,
            title='Effective strategies for managing loud household noises?',
            defaults={
                'category': 'Sensory Regulation',
                'content': (
                    "Hello fellow parents! We recently started using a 3-minute visual timer before blending or vacuuming, "
                    "and it has greatly lowered our son's distress. What sensory adaptations or routines have worked best in your homes?"
                ),
                'moderation_status': CommunityPost.ModerationStatus.APPROVED
            }
        )

        CommunityComment.objects.get_or_create(
            post=post,
            author=specialist_user,
            content=(
                "Wonderful strategy, Sarah! Empowering the child by letting them push the power button with your guidance "
                "also turns an unpredictable sensory threat into a predictable cause-and-effect action."
            )
        )
        self.stdout.write('  Created sample Community Post and Specialist Response')

        self.stdout.write(self.style.SUCCESS('\nDatabase seeding completed successfully!'))
