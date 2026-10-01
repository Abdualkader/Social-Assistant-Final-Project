"""
Automated Test Suite for API v1 Architecture & Foundation
Week 3: Verifies REST endpoints, serializers, validation, service layer, and standardized response envelopes.
"""

from datetime import date, datetime, timedelta, timezone
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from core.models import User, Child, Activity, BehaviorLog, ActivityLog


class ApiFoundationTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Seed test parent
        self.parent = User.objects.create_user(
            username='test_parent',
            email='parent@test.com',
            password='TestPassword123!',
            first_name='Fatima',
            last_name='Zahra',
            role=User.Role.PARENT
        )

        # Seed test child
        self.child = Child.objects.create(
            parent=self.parent,
            name='Tariq',
            date_of_birth=date(2018, 6, 15),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Emerging verbal skills',
            sensory_notes='Sensitive to sudden whistles'
        )

        # Seed test activity
        self.activity = Activity.objects.create(
            title='Sensory Water Play with Cups',
            category=Activity.Category.SENSORY,
            difficulty=Activity.Difficulty.EASY,
            description='Warm water pouring with textured plastic cups.',
            learning_objectives='Tactile desensitization and motor coordination.'
        )

        # Seed test behavior log
        self.behavior_log = BehaviorLog.objects.create(
            child=self.child,
            behavior_type=BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
            observation='Covering eyes and turning away',
            event_description='Triggered by direct sunlight reflection on glass.',
            trigger_description='Direct sunlight glare',
            intensity=2,
            intervention_used='Drew window curtains and offered shaded sunglasses.',
            timestamp=datetime.now(timezone.utc) - timedelta(hours=1)
        )

    # --------------------------------------------------------------------------
    # 1. Health & Discovery Endpoints
    # --------------------------------------------------------------------------
    def test_legacy_health_check_preserved(self):
        """Verify Week 1 /api/health/ remains fully functional."""
        response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data.get('status'), 'ok')

    def test_v1_health_check_standardized_envelope(self):
        """Verify versioned /api/v1/health/ returns standardized success envelope."""
        response = self.client.get('/api/v1/health/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['status'], 'ok')
        self.assertEqual(response.data['data']['api_version'], 'v1')

    def test_v1_discovery_index(self):
        """Verify /api/v1/ lists all available service routes."""
        response = self.client.get('/api/v1/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        endpoints = response.data['data']['endpoints']
        self.assertIn('children', endpoints)
        self.assertIn('activities', endpoints)
        self.assertIn('behavior_logs', endpoints)

    # --------------------------------------------------------------------------
    # 2. Child API Endpoints & Validation
    # --------------------------------------------------------------------------
    def test_get_children_list(self):
        """GET /api/v1/children/ returns child list with success envelope."""
        response = self.client.get('/api/v1/children/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['name'], 'Tariq')
        self.assertEqual(response.data['meta']['count'], 1)

    def test_get_child_detail(self):
        """GET /api/v1/children/<id>/ returns single child details."""
        response = self.client.get(f'/api/v1/children/{self.child.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['name'], 'Tariq')

    def test_create_child_valid(self):
        """POST /api/v1/children/ creates new child record."""
        payload = {
            'parent': self.parent.id,
            'name': 'Yasmin',
            'date_of_birth': '2020-03-10',
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Fluent speech, mild social challenges',
            'sensory_notes': 'Calmed by classical audio'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['name'], 'Yasmin')
        self.assertTrue(Child.objects.filter(name='Yasmin').exists())

    def test_create_child_invalid_future_date_fails(self):
        """POST /api/v1/children/ with future date_of_birth returns validation error."""
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        payload = {
            'parent': self.parent.id,
            'name': 'Baby',
            'date_of_birth': tomorrow,
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Infant level'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'VALIDATION_ERROR')
        self.assertIn('date_of_birth', response.data['error']['details'])

    # --------------------------------------------------------------------------
    # 3. Activity API Endpoints & Filtering
    # --------------------------------------------------------------------------
    def test_get_activities_list_and_filters(self):
        """GET /api/v1/activities/ returns catalog and supports category filter."""
        # Add a second activity with motor category
        Activity.objects.create(
            title='Balance Beam Stepping',
            category=Activity.Category.MOTOR,
            difficulty=Activity.Difficulty.MEDIUM,
            description='Walk across low foam beam.',
            learning_objectives='Vestibular balance.'
        )

        response = self.client.get('/api/v1/activities/?category=SENSORY')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['category'], 'SENSORY')

    # --------------------------------------------------------------------------
    # 4. Behavior Log Endpoints & Range Validation
    # --------------------------------------------------------------------------
    def test_get_behavior_logs_list(self):
        """GET /api/v1/behavior-logs/ returns behavior list."""
        response = self.client.get(f'/api/v1/behavior-logs/?child_id={self.child.id}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['intensity'], 2)

    def test_create_behavior_log_valid(self):
        """POST /api/v1/behavior-logs/ records observation with valid data."""
        payload = {
            'child': self.child.id,
            'behavior_type': 'STIMMING',
            'observation': 'Hand flapping when excited',
            'event_description': 'Happened during preferred animated show.',
            'trigger_description': 'High positive emotional excitement',
            'intensity': 1,
            'intervention_used': 'No intervention needed; allowed natural self-regulation.',
            'timestamp': datetime.now(timezone.utc).isoformat()
        }
        response = self.client.post('/api/v1/behavior-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['intensity'], 1)

    def test_create_behavior_log_invalid_intensity_range(self):
        """POST /api/v1/behavior-logs/ with intensity > 5 fails validation."""
        payload = {
            'child': self.child.id,
            'behavior_type': 'MELTDOWN',
            'observation': 'Severe scream',
            'event_description': 'Overwhelmed',
            'intensity': 10,  # Invalid: max allowed is 5
            'timestamp': datetime.now(timezone.utc).isoformat()
        }
        response = self.client.post('/api/v1/behavior-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'VALIDATION_ERROR')
        self.assertIn('intensity', response.data['error']['details'])

    # --------------------------------------------------------------------------
    # 5. Error Handling & 404 Envelopes
    # --------------------------------------------------------------------------
    def test_not_found_returns_standard_error_envelope(self):
        """Non-existent resource returns 404 with standardized error envelope."""
        response = self.client.get('/api/v1/children/999999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'NOT_FOUND')
        self.assertIn('message', response.data['error'])

    # --------------------------------------------------------------------------
    # 6. Roadmap Placeholder Endpoints
    # --------------------------------------------------------------------------
    def test_module_placeholders(self):
        """Verify placeholder endpoints return status and milestone info."""
        for endpoint, milestone in [
            ('/api/v1/auth/', 'Week 4'),
            ('/api/v1/ai/', 'Week 9'),
            ('/api/v1/reports/', 'Week 12'),
            ('/api/v1/community/', 'Week 14'),
        ]:
            res = self.client.get(endpoint)
            self.assertEqual(res.status_code, status.HTTP_200_OK)
            self.assertTrue(res.data['success'])
            self.assertEqual(res.data['data']['milestone'], milestone)
