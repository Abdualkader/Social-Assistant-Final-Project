"""
Automated Test Suite for API v1 Architecture, Authentication, and RBAC
Week 4: Comprehensive test coverage for Registration, Login, JWT tokens, Protected Routes, and Role-Based Access Control.
"""

from datetime import date, datetime, timedelta
from django.utils import timezone
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
import jwt
from django.conf import settings

from core.models import (
    User,
    Child,
    Activity,
    BehaviorLog,
    ActivityLog,
    SpecialistChildAssignment,
    AIInteraction,
    Report,
    CommunityPost,
    CommunityComment,
)
from api.services.jwt_service import JWTService


class AuthenticationAndRBACTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Create Parent 1 with a child
        self.parent1 = User.objects.create_user(
            username='parent_fatima',
            email='fatima@example.com',
            password='Password123!',
            first_name='Fatima',
            last_name='Zahra',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Tariq',
            date_of_birth=date(2018, 6, 15),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Emerging verbal skills',
            sensory_notes='Sensitive to sudden whistles'
        )

        # 2. Create Parent 2 with a child (for unauthorized cross-access testing)
        self.parent2 = User.objects.create_user(
            username='parent_omar',
            email='omar@example.com',
            password='Password123!',
            first_name='Omar',
            last_name='Farooq',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Layla',
            date_of_birth=date(2019, 4, 10),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Mild sensory sensitivity',
            sensory_notes='Sensitive to bright lights'
        )

        # 3. Create Specialist
        self.specialist = User.objects.create_user(
            username='spec_mona',
            email='mona@specialist.com',
            password='Password123!',
            first_name='Mona',
            last_name='Hassan',
            role=User.Role.SPECIALIST
        )

        # Assign Specialist to child1 (approved)
        self.assignment = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # 4. Create Administrator
        self.admin_user = User.objects.create_user(
            username='admin_khalid',
            email='admin@platform.com',
            password='AdminPassword123!',
            first_name='Khalid',
            last_name='Al-Nasser',
            role=User.Role.ADMINISTRATOR,
            is_staff=True
        )

        # 5. Create Sample Activity
        self.activity = Activity.objects.create(
            title='Sensory Water Play with Cups',
            category=Activity.Category.SENSORY,
            difficulty=Activity.Difficulty.EASY,
            description='Warm water pouring with textured plastic cups.',
            learning_objectives='Tactile desensitization and motor coordination.'
        )

    def authenticate_user(self, user):
        """Helper to generate JWT and attach Bearer header to test client."""
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        return token

    # ==========================================================================
    # 1. USER REGISTRATION TESTS
    # ==========================================================================
    def test_registration_valid_parent(self):
        """Valid parent registration returns 201, JWT token, and safe user data."""
        payload = {
            'name': 'Amina Saeed',
            'email': 'amina.saeed@example.com',
            'password': 'SecurePass123!',
            'role': 'PARENT',
            'phone_number': '+966500000001'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertIn('token', response.data['data'])
        self.assertEqual(response.data['data']['user']['email'], 'amina.saeed@example.com')
        self.assertEqual(response.data['data']['user']['role'], 'PARENT')
        # Ensure password is not exposed
        self.assertNotIn('password', response.data['data']['user'])

        # Verify password in DB is hashed, not plaintext
        created_user = User.objects.get(email='amina.saeed@example.com')
        self.assertTrue(created_user.check_password('SecurePass123!'))
        self.assertNotEqual(created_user.password, 'SecurePass123!')

    def test_registration_valid_specialist(self):
        """Valid specialist registration returns 201 and role is SPECIALIST."""
        payload = {
            'name': 'Dr. Tariq Specialist',
            'email': 'dr.tariq@clinic.org',
            'password': 'StrongDocPass2026!',
            'role': 'SPECIALIST'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['user']['role'], 'SPECIALIST')

    def test_registration_invalid_email(self):
        """Registration with invalid email format fails with 400 VALIDATION_ERROR."""
        payload = {
            'name': 'Invalid Email User',
            'email': 'not-an-email',
            'password': 'StrongPass123!',
            'role': 'PARENT'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'VALIDATION_ERROR')
        self.assertIn('email', response.data['error']['details'])

    def test_registration_duplicate_email(self):
        """Registration with duplicate email returns 400 VALIDATION_ERROR."""
        payload = {
            'name': 'Duplicate Fatima',
            'email': 'fatima@example.com',  # already exists in setUp
            'password': 'StrongPass123!',
            'role': 'PARENT'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])
        self.assertIn('email', response.data['error']['details'])

    def test_registration_weak_password(self):
        """Registration with short or weak password fails with 400 VALIDATION_ERROR."""
        # Too short (< 8 chars)
        payload = {
            'name': 'Short Pass',
            'email': 'short@example.com',
            'password': 'short',
            'role': 'PARENT'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data['error']['details'])

        # No digits
        payload['password'] = 'AllLettersNoDigits!'
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data['error']['details'])

    def test_registration_admin_role_rejected(self):
        """Self-registration of ADMINISTRATOR role is rejected."""
        payload = {
            'name': 'Fake Admin',
            'email': 'hacker@example.com',
            'password': 'StrongPass123!',
            'role': 'ADMINISTRATOR'
        }
        response = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('role', response.data['error']['details'])

    # ==========================================================================
    # 2. USER LOGIN TESTS
    # ==========================================================================
    def test_login_successful(self):
        """Login with correct credentials returns 200, JWT token, and profile."""
        payload = {
            'email': 'fatima@example.com',
            'password': 'Password123!'
        }
        response = self.client.post('/api/v1/auth/login/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertIn('token', response.data['data'])
        self.assertEqual(response.data['data']['user']['email'], 'fatima@example.com')

    def test_login_incorrect_password(self):
        """Login with incorrect password returns 401 with generic error message."""
        payload = {
            'email': 'fatima@example.com',
            'password': 'WrongPassword999!'
        }
        response = self.client.post('/api/v1/auth/login/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(response.data['success'])
        # Generic message prevents password guessing disclosure
        self.assertIn('Invalid email or password', response.data['error']['message'])

    def test_login_non_existent_account(self):
        """Login with non-existent email returns 401 with generic error message."""
        payload = {
            'email': 'does_not_exist@example.com',
            'password': 'Password123!'
        }
        response = self.client.post('/api/v1/auth/login/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(response.data['success'])
        # Generic message prevents email enumeration
        self.assertIn('Invalid email or password', response.data['error']['message'])

    # ==========================================================================
    # 3. JWT AUTHENTICATION & PROTECTED ROUTES TESTS
    # ==========================================================================
    def test_unauthenticated_request_rejected(self):
        """Protected endpoints reject unauthenticated requests with 401 Unauthorized."""
        for url in ['/api/v1/children/', '/api/v1/auth/me/', '/api/v1/profile/']:
            self.client.credentials()  # Clear auth credentials
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
            self.assertFalse(response.data['success'])

    def test_authenticated_request_accepted(self):
        """Protected endpoints accept requests with valid JWT Bearer token."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['email'], self.parent1.email)

    def test_profile_alias_endpoint(self):
        """GET /api/v1/profile/ returns user profile when authenticated."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['data']['email'], self.parent1.email)

    def test_invalid_jwt_token_rejected(self):
        """Malformed or tampered token returns 401 Unauthorized."""
        self.client.credentials(HTTP_AUTHORIZATION='Bearer invalid.garbage.token')
        response = self.client.get('/api/v1/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(response.data['success'])

    def test_expired_jwt_token_rejected(self):
        """Expired JWT token returns 401 Unauthorized."""
        # Generate token expired 2 hours ago
        now = timezone.now()
        payload = {
            'user_id': self.parent1.id,
            'email': self.parent1.email,
            'role': self.parent1.role,
            'full_name': self.parent1.get_full_name(),
            'iat': int((now - timedelta(hours=3)).timestamp()),
            'exp': int((now - timedelta(hours=2)).timestamp()),
        }
        expired_token = jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {expired_token}')

        response = self.client.get('/api/v1/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'TOKEN_EXPIRED')

    def test_logout_endpoint(self):
        """POST /api/v1/auth/logout/ confirms successful token invalidation."""
        self.authenticate_user(self.parent1)
        response = self.client.post('/api/v1/auth/logout/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

    # ==========================================================================
    # 4. ROLE-BASED ACCESS CONTROL (RBAC) TESTS
    # ==========================================================================
    def test_parent_can_access_own_child(self):
        """Parent 1 can view their own child's detail."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['name'], 'Tariq')

    def test_parent_cannot_access_other_parent_child(self):
        """Parent 1 attempting to access Parent 2's child gets 403 Forbidden."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_parent_list_only_contains_own_children(self):
        """Parent 1's GET /api/v1/children/ list only returns their own children."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/children/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['id'], self.child1.id)

    def test_parent_cannot_log_behavior_for_other_child(self):
        """Parent 1 attempting to record behavior for Parent 2's child gets 403 Forbidden."""
        self.authenticate_user(self.parent1)
        payload = {
            'child': self.child2.id,  # Child belongs to parent2
            'behavior_type': 'STIMMING',
            'observation': 'Unauthorized observation',
            'event_description': 'Attempting unauthorized observation for child 2.',
            'intensity': 2,
            'timestamp': timezone.now().isoformat()
        }
        response = self.client.post('/api/v1/behavior-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_specialist_can_access_assigned_child(self):
        """Specialist can view details of an assigned & approved child."""
        self.authenticate_user(self.specialist)
        response = self.client.get(f'/api/v1/children/{self.child1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['name'], 'Tariq')

    def test_specialist_cannot_access_unassigned_child(self):
        """Specialist attempting to access unassigned child gets 403 Forbidden."""
        self.authenticate_user(self.specialist)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_specialist_cannot_create_child_profile(self):
        """Specialist attempting to create a child profile gets 403 Forbidden."""
        self.authenticate_user(self.specialist)
        payload = {
            'name': 'Unauthorized Child',
            'date_of_birth': '2019-01-01',
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Normal'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_access_any_child(self):
        """Administrator can access any child profile across the platform."""
        self.authenticate_user(self.admin_user)
        # Child 1 (Parent 1)
        res1 = self.client.get(f'/api/v1/children/{self.child1.id}/')
        self.assertEqual(res1.status_code, status.HTTP_200_OK)

        # Child 2 (Parent 2)
        res2 = self.client.get(f'/api/v1/children/{self.child2.id}/')
        self.assertEqual(res2.status_code, status.HTTP_200_OK)

    def test_admin_sees_all_children_in_list(self):
        """Administrator's GET /api/v1/children/ returns all children in system."""
        self.authenticate_user(self.admin_user)
        response = self.client.get('/api/v1/children/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['data']), 2)

    # ==========================================================================
    # 5. PUBLIC & HEALTH ENDPOINTS REMAIN FUNCTIONAL
    # ==========================================================================
    def test_public_health_endpoints_accessible_without_auth(self):
        """GET /api/health/ and /api/v1/ remain open for public monitoring."""
        self.client.credentials()  # No token
        res_health = self.client.get('/api/health/')
        self.assertEqual(res_health.status_code, status.HTTP_200_OK)

        res_v1 = self.client.get('/api/v1/')
        self.assertEqual(res_v1.status_code, status.HTTP_200_OK)

    # ==========================================================================
    # 6. WEEK 5: PARENT PROFILE & CHILD PROFILE MODULE TESTS
    # ==========================================================================
    def test_parent_view_profile_success(self):
        """Parent can view their own profile details with all required fields."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/profile/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.data['data']
        self.assertEqual(data['email'], self.parent1.email)
        self.assertEqual(data['role'], User.Role.PARENT)
        self.assertEqual(data['role_display'], 'Parent')
        self.assertIn('created_at', data)
        self.assertIn('name', data)

    def test_parent_view_profile_without_trailing_slash(self):
        """GET /api/v1/profile without trailing slash works identically."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/profile')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['data']['email'], self.parent1.email)

    def test_parent_update_profile_success(self):
        """Parent can update editable fields (name, phone, metadata)."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'Fatima Al-Zahra Updated',
            'phone_number': '+966509998877',
            'profile_metadata': {
                'bio': 'Dedicated parent advocate',
                'preferred_language': 'ar'
            }
        }
        response = self.client.put('/api/v1/profile/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.parent1.refresh_from_db()
        self.assertEqual(self.parent1.first_name, 'Fatima')
        self.assertEqual(self.parent1.last_name, 'Al-Zahra Updated')
        self.assertEqual(self.parent1.phone_number, '+966509998877')
        self.assertEqual(self.parent1.profile_metadata.get('bio'), 'Dedicated parent advocate')

    def test_parent_update_profile_partial(self):
        """PATCH /api/v1/profile/ allows partial field updates."""
        self.authenticate_user(self.parent1)
        response = self.client.patch('/api/v1/profile/', {'phone_number': '+966551122334'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.parent1.refresh_from_db()
        self.assertEqual(self.parent1.phone_number, '+966551122334')

    def test_parent_update_profile_duplicate_email_rejected(self):
        """Parent cannot change their email to an email already in use."""
        self.authenticate_user(self.parent1)
        # Attempt to take parent2's email
        response = self.client.put('/api/v1/profile/', {'email': self.parent2.email}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_parent_update_profile_cannot_escalate_role(self):
        """Parent cannot alter their system role to SPECIALIST or ADMINISTRATOR."""
        self.authenticate_user(self.parent1)
        response = self.client.put(
            '/api/v1/profile/',
            {'name': 'Fatima Attempting Hack', 'role': 'ADMINISTRATOR'},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.parent1.refresh_from_db()
        # Role must strictly remain PARENT
        self.assertEqual(self.parent1.role, User.Role.PARENT)

    def test_parent_create_child_with_relationship(self):
        """Parent can create a child with relationship, diagnosis, and developmental level."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'Zaid',
            'date_of_birth': '2021-03-20',
            'diagnosis_info': 'LEVEL_1',
            'relationship': 'MOTHER',
            'developmental_level': 'Strong motor skills, working on eye contact',
            'sensory_notes': 'Prefers dim lighting during reading'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        data = response.data['data']
        self.assertEqual(data['name'], 'Zaid')
        self.assertEqual(data['relationship'], 'MOTHER')
        self.assertEqual(data['relationship_display'], 'Mother')
        self.assertEqual(data['parent'], self.parent1.id)

    def test_parent_create_child_forces_own_parent_id(self):
        """Parent attempting to inject another parent ID in child creation is overridden."""
        self.authenticate_user(self.parent1)
        payload = {
            'parent': self.parent2.id,  # Attempting to assign to Parent 2
            'name': 'Tampering Child',
            'date_of_birth': '2020-01-01',
            'diagnosis_info': 'LEVEL_2',
            'developmental_level': 'Age appropriate communication'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        # Backend must force parent to authenticated user (parent1)
        created_child = Child.objects.get(name='Tampering Child')
        self.assertEqual(created_child.parent, self.parent1)

    def test_child_validation_future_date_rejected(self):
        """Child creation with a future date of birth is rejected with validation error."""
        self.authenticate_user(self.parent1)
        future_date = (date.today() + timedelta(days=5)).isoformat()
        payload = {
            'name': 'Future Child',
            'date_of_birth': future_date,
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Normal development'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_child_validation_short_name_rejected(self):
        """Child creation with single-letter name is rejected."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'A',
            'date_of_birth': '2020-01-01',
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Normal development'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_child_validation_short_developmental_level_rejected(self):
        """Child creation with developmental level under 3 chars is rejected."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'Valid Name',
            'date_of_birth': '2020-01-01',
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'No'
        }
        response = self.client.post('/api/v1/children/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_parent_update_own_child_success(self):
        """Parent can successfully update their own child profile."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'Tariq Al-Mansoor',
            'date_of_birth': '2018-06-15',
            'diagnosis_info': 'LEVEL_3',
            'relationship': 'FATHER',
            'developmental_level': 'Updated verbal progression and speech therapy notes',
            'sensory_notes': 'New calming playlist effective'
        }
        response = self.client.put(f'/api/v1/children/{self.child1.id}/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.child1.refresh_from_db()
        self.assertEqual(self.child1.name, 'Tariq Al-Mansoor')
        self.assertEqual(self.child1.diagnosis_info, Child.DiagnosisLevel.LEVEL_3)
        self.assertEqual(self.child1.relationship, 'FATHER')

    def test_parent_cannot_update_other_parent_child(self):
        """Parent 1 attempting to update Parent 2's child gets 403 Forbidden."""
        self.authenticate_user(self.parent1)
        payload = {
            'name': 'Unauthorized Rename',
            'date_of_birth': '2019-04-10',
            'diagnosis_info': 'LEVEL_1',
            'developmental_level': 'Hacked description'
        }
        response = self.client.put(f'/api/v1/children/{self.child2.id}/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])
        # Child 2 name must be unchanged
        self.child2.refresh_from_db()
        self.assertEqual(self.child2.name, 'Layla')

    def test_parent_delete_own_child_success(self):
        """Parent can delete their own child profile."""
        self.authenticate_user(self.parent1)
        # Create temporary child to delete
        temp_child = Child.objects.create(
            parent=self.parent1,
            name='Temp Child',
            date_of_birth=date(2022, 1, 1),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Temporary'
        )
        response = self.client.delete(f'/api/v1/children/{temp_child.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Child.objects.filter(id=temp_child.id).exists())

    def test_parent_cannot_delete_other_parent_child(self):
        """Parent 1 attempting to delete Parent 2's child gets 403 Forbidden."""
        self.authenticate_user(self.parent1)
        response = self.client.delete(f'/api/v1/children/{self.child2.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        # Verify child2 still exists
        self.assertTrue(Child.objects.filter(id=self.child2.id).exists())

    def test_unauthenticated_child_endpoints_blocked(self):
        """Unauthenticated requests to children endpoints return 401 Unauthorized."""
        self.client.credentials()  # Remove credentials
        res_list = self.client.get('/api/v1/children/')
        self.assertEqual(res_list.status_code, status.HTTP_401_UNAUTHORIZED)

        res_create = self.client.post('/api/v1/children/', {'name': 'Test'}, format='json')
        self.assertEqual(res_create.status_code, status.HTTP_401_UNAUTHORIZED)

        res_detail = self.client.get(f'/api/v1/children/{self.child1.id}/')
        self.assertEqual(res_detail.status_code, status.HTTP_401_UNAUTHORIZED)

        res_delete = self.client.delete(f'/api/v1/children/{self.child1.id}/')
        self.assertEqual(res_delete.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_nonexistent_child_returns_404(self):
        """Requesting non-existent child ID returns 404 Not Found."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/children/999999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


# ==============================================================================
# WEEK 6: ACTIVITY LIBRARY TEST SUITE
# ==============================================================================

class ActivityLibraryTests(TestCase):
    """
    Comprehensive tests for Week 6 Activity Library:
    - Catalog listing for Parents & Specialists
    - Unauthenticated access control (401)
    - Search across title, description, and learning objectives
    - Category filtering
    - Difficulty filtering
    - Combined filtering
    - Activity details view
    - Invalid/Non-existent activity ID (404)
    - Data-driven category and difficulty metadata endpoint
    """

    def setUp(self):
        self.client = APIClient()

        # Create parent user
        self.parent = User.objects.create_user(
            username='parent_layla',
            email='layla.test@example.com',
            password='Password123!',
            first_name='Layla',
            last_name='Hassan',
            role=User.Role.PARENT
        )

        # Create specialist user
        self.specialist = User.objects.create_user(
            username='specialist_khalid',
            email='khalid.spec@example.com',
            password='Password123!',
            first_name='Khalid',
            last_name='Ghamdi',
            role=User.Role.SPECIALIST
        )

        # Create test activities
        self.act_comm_easy = Activity.objects.create(
            title='Practice Greeting and Wave',
            category=Activity.Category.COMMUNICATION,
            difficulty=Activity.Difficulty.EASY,
            description='Practice initiating and reciprocating a simple wave and greeting.',
            learning_objectives='Practice initiating a simple greeting and eye gaze.'
        )

        self.act_social_med = Activity.objects.create(
            title='Turn-Taking Board Game',
            category=Activity.Category.SOCIAL,
            difficulty=Activity.Difficulty.MEDIUM,
            description='Roll a soft die and wait for peers turn patiently.',
            learning_objectives='Encourage social reciprocity and patient waiting.'
        )

        self.act_sensory_easy = Activity.objects.create(
            title='Sensory Water Play with Cups',
            category=Activity.Category.SENSORY,
            difficulty=Activity.Difficulty.EASY,
            description='Warm water pouring with soft textured plastic cups.',
            learning_objectives='Tactile desensitization and fine motor control.'
        )

        self.act_motor_hard = Activity.objects.create(
            title='Obstacle Balance Course',
            category=Activity.Category.MOTOR,
            difficulty=Activity.Difficulty.HARD,
            description='Navigate foam pads, taped floor lines, and stepping stones.',
            learning_objectives='Develop gross motor balance and vestibular stability.'
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        return token

    def test_parent_can_list_activities(self):
        """Authenticated parent can browse the activity library catalog."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertGreaterEqual(len(response.data['data']), 4)
        self.assertIn('meta', response.data)
        self.assertIn('available_categories', response.data['meta'])
        self.assertIn('available_difficulties', response.data['meta'])

    def test_specialist_can_list_activities(self):
        """Authenticated specialist can browse the activity library."""
        self.authenticate_user(self.specialist)
        response = self.client.get('/api/v1/activities/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertGreaterEqual(len(response.data['data']), 4)

    def test_unauthenticated_activity_browsing_blocked(self):
        """Unauthenticated requests to activity endpoints return 401 Unauthorized."""
        self.client.credentials()  # Clear auth
        response = self.client.get('/api/v1/activities/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(response.data['success'])

    def test_filter_activities_by_category(self):
        """Filtering activities by category returns only matching items."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?category=COMMUNICATION')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        for item in response.data['data']:
            self.assertEqual(item['category'], 'COMMUNICATION')
        self.assertTrue(any(item['id'] == self.act_comm_easy.id for item in response.data['data']))

    def test_filter_activities_by_difficulty(self):
        """Filtering activities by difficulty returns only matching items."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?difficulty=EASY')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        for item in response.data['data']:
            self.assertEqual(item['difficulty'], 'EASY')

    def test_search_activities_by_title_keyword(self):
        """Searching by keyword in title returns relevant activities."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?search=Greeting')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['id'], self.act_comm_easy.id)

    def test_search_activities_by_learning_objective_keyword(self):
        """Searching by keyword in learning objectives returns relevant activities."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?search=vestibular')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['id'], self.act_motor_hard.id)

    def test_combined_category_difficulty_and_search_filter(self):
        """Filtering by category, difficulty, and search simultaneously."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?category=SENSORY&difficulty=EASY&search=water')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['id'], self.act_sensory_easy.id)

    def test_empty_search_results_handled_gracefully(self):
        """Searching for non-existent keyword returns empty list with 200 OK."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/?search=nonexistentterm12345')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data'], [])

    def test_get_activity_details_success(self):
        """Authenticated user can view individual activity details with complete fields."""
        self.authenticate_user(self.parent)
        response = self.client.get(f'/api/v1/activities/{self.act_comm_easy.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        data = response.data['data']
        self.assertEqual(data['id'], self.act_comm_easy.id)
        self.assertEqual(data['title'], 'Practice Greeting and Wave')
        self.assertEqual(data['category'], 'COMMUNICATION')
        self.assertEqual(data['category_ar'], 'التواصل واللغة')
        self.assertEqual(data['difficulty'], 'EASY')
        self.assertEqual(data['difficulty_ar'], 'سهل / مبتدئ')
        self.assertEqual(data['icon'], '💬')
        self.assertIn('created_at', data)
        self.assertIn('description', data)
        self.assertIn('learning_objectives', data)

    def test_get_nonexistent_activity_returns_404(self):
        """Requesting non-existent activity returns 404 NOT_FOUND."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/999999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(response.data['success'])
        self.assertEqual(response.data['error']['code'], 'NOT_FOUND')

    def test_activity_categories_metadata_endpoint(self):
        """Categories metadata endpoint returns data-driven categories and difficulties."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/activities/categories/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        data = response.data['data']
        self.assertIn('categories', data)
        self.assertIn('difficulties', data)
        self.assertEqual(len(data['categories']), 6)
        self.assertEqual(len(data['difficulties']), 3)
        self.assertTrue(any(c['key'] == 'COMMUNICATION' for c in data['categories']))
        self.assertTrue(any(d['key'] == 'EASY' for d in data['difficulties']))

    def test_authenticated_user_can_create_activity(self):
        """Authenticated user can add a new developmental activity to the catalog."""
        self.authenticate_user(self.specialist)
        payload = {
            'title': 'Calm Bubble Breathing',
            'category': 'SENSORY',
            'difficulty': 'EASY',
            'description': 'Blow slow soap bubbles together to practice deep steady exhalation.',
            'learning_objectives': 'Self-regulation and calm breathing cadence.'
        }
        response = self.client.post('/api/v1/activities/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['title'], 'Calm Bubble Breathing')

    def test_create_activity_validation_rejects_short_title(self):
        """Creating an activity with a short title or description fails validation."""
        self.authenticate_user(self.specialist)
        payload = {
            'title': 'Hi',
            'category': 'SENSORY',
            'difficulty': 'EASY',
            'description': 'Too short',
            'learning_objectives': 'Goal'
        }
        response = self.client.post('/api/v1/activities/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_unauthenticated_create_activity_blocked(self):
        """Unauthenticated requests cannot create catalog activities."""
        self.client.credentials()
        response = self.client.post('/api/v1/activities/', {'title': 'Test Activity'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ==============================================================================
# WEEK 7: ACTIVITY ASSIGNMENT & COMPLETION TEST SUITE
# ==============================================================================

class ActivityAssignmentAndCompletionTests(TestCase):
    """
    Comprehensive tests for Week 7 Activity Assignment & Completion:
    - Activity assignment by parent for their own child
    - Ownership authorization (Parent cannot assign to other parent's child -> 403)
    - Data integrity checks (non-existent child or activity -> 400)
    - Default log state verification (status=ASSIGNED, completed=False, score=None)
    - Activity completion with score validation (0-100 range)
    - Child activities list endpoint (/api/v1/children/<id>/activities/)
    - IDOR protection on completion & detail endpoints
    - Specialist authorized assignment & completion
    """

    def setUp(self):
        self.client = APIClient()

        # Parent 1 with Child 1
        self.parent1 = User.objects.create_user(
            username='parent_noura',
            email='noura@example.com',
            password='Password123!',
            first_name='Noura',
            last_name='Salem',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Ziyad',
            date_of_birth=date(2018, 3, 20),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Emerging communication'
        )

        # Parent 2 with Child 2 (for authorization / IDOR testing)
        self.parent2 = User.objects.create_user(
            username='parent_khalil',
            email='khalil@example.com',
            password='Password123!',
            first_name='Khalil',
            last_name='Ibrahim',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Yousef',
            date_of_birth=date(2019, 7, 10),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Mild sensory overload'
        )

        # Specialist linked to Child 1
        self.specialist = User.objects.create_user(
            username='spec_dr_huda',
            email='dr.huda@therapy.com',
            password='Password123!',
            first_name='Huda',
            last_name='Therapist',
            role=User.Role.SPECIALIST
        )
        SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # Sample Activities
        self.activity_sensory = Activity.objects.create(
            title='Sensory Calming Corner',
            category=Activity.Category.SENSORY,
            difficulty=Activity.Difficulty.EASY,
            description='Quiet sensory-friendly space with weighted blanket and low lighting.',
            learning_objectives='Nervous system down-regulation and emotional self-calming.'
        )
        self.activity_comm = Activity.objects.create(
            title='PECS Picture Requesting',
            category=Activity.Category.COMMUNICATION,
            difficulty=Activity.Difficulty.MEDIUM,
            description='Exchange picture card for desired item.',
            learning_objectives='Functional non-verbal communication initiation.'
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        return token

    # --- ASSIGNMENT TESTS ---

    def test_parent_assign_activity_success(self):
        """Authorized parent can assign an activity to their own child."""
        self.authenticate_user(self.parent1)
        payload = {
            'child_id': self.child1.id,
            'activity_id': self.activity_sensory.id,
            'notes': 'Start with 10 minutes in the morning.'
        }
        response = self.client.post('/api/v1/activity-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])

        data = response.data['data']
        self.assertEqual(data['child'], self.child1.id)
        self.assertEqual(data['child_name'], 'Ziyad')
        self.assertEqual(data['activity'], self.activity_sensory.id)
        self.assertEqual(data['activity_title'], 'Sensory Calming Corner')
        self.assertEqual(data['assignment_status'], 'ASSIGNED')
        self.assertFalse(data['completion_status'])
        self.assertIsNone(data['score'])
        self.assertEqual(data['notes'], 'Start with 10 minutes in the morning.')
        self.assertIsNotNone(data['assigned_at'])
        self.assertIsNone(data['completed_at'])

        # Verify record in DB
        db_log = ActivityLog.objects.get(pk=data['id'])
        self.assertEqual(db_log.child, self.child1)
        self.assertEqual(db_log.activity, self.activity_sensory)
        self.assertEqual(db_log.assigned_by, self.parent1)
        self.assertFalse(db_log.completion_status)
        self.assertIsNone(db_log.score)

    def test_parent_cannot_assign_activity_to_another_parents_child(self):
        """Parent 1 attempting to assign an activity to Parent 2's child is rejected with 403."""
        self.authenticate_user(self.parent1)
        payload = {
            'child_id': self.child2.id,  # Belongs to Parent 2
            'activity_id': self.activity_sensory.id
        }
        response = self.client.post('/api/v1/activity-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

        # Verify no log was created in DB for child 2
        self.assertFalse(ActivityLog.objects.filter(child=self.child2).exists())

    def test_assign_to_nonexistent_child_fails(self):
        """Assigning an activity to a non-existent child ID returns 400 Bad Request."""
        self.authenticate_user(self.parent1)
        payload = {
            'child_id': 999999,
            'activity_id': self.activity_sensory.id
        }
        response = self.client.post('/api/v1/activity-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_assign_nonexistent_activity_fails(self):
        """Assigning a non-existent activity ID returns 400 Bad Request."""
        self.authenticate_user(self.parent1)
        payload = {
            'child_id': self.child1.id,
            'activity_id': 999999
        }
        response = self.client.post('/api/v1/activity-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_unauthenticated_assignment_blocked(self):
        """Unauthenticated assignment request returns 401."""
        self.client.credentials()  # Clear credentials
        payload = {
            'child_id': self.child1.id,
            'activity_id': self.activity_sensory.id
        }
        response = self.client.post('/api/v1/activity-logs/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # --- CHILD ACTIVITIES LIST & HISTORY TESTS ---

    def test_get_child_activities_list_success(self):
        """Parent can view the activities list and completion status for their child."""
        self.authenticate_user(self.parent1)

        # Create two logs for child1: one pending, one completed
        log1 = ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_sensory,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.ASSIGNED,
            completion_status=False
        )
        log2 = ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_comm,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=88,
            completed_at=timezone.now()
        )

        response = self.client.get(f'/api/v1/children/{self.child1.id}/activities/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 2)
        self.assertIn('meta', response.data)
        self.assertEqual(response.data['meta']['total_count'], 2)
        self.assertEqual(response.data['meta']['completed_count'], 1)
        self.assertEqual(response.data['meta']['pending_count'], 1)

    def test_parent_cannot_view_other_parents_child_activities(self):
        """Parent 1 attempting to view activities of Parent 2's child is rejected with 403."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/activities/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_filter_child_activities_by_completion_status(self):
        """Filtering child activities by completion status returns filtered subset."""
        self.authenticate_user(self.parent1)
        ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_sensory,
            assigned_by=self.parent1,
            completion_status=False
        )
        ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_comm,
            assigned_by=self.parent1,
            completion_status=True,
            score=95,
            completed_at=timezone.now()
        )

        # Filter pending
        res_pending = self.client.get(f'/api/v1/children/{self.child1.id}/activities/?completed=false')
        self.assertEqual(res_pending.status_code, status.HTTP_200_OK)
        for item in res_pending.data['data']:
            self.assertFalse(item['completion_status'])

        # Filter completed
        res_completed = self.client.get(f'/api/v1/children/{self.child1.id}/activities/?completed=true')
        self.assertEqual(res_completed.status_code, status.HTTP_200_OK)
        for item in res_completed.data['data']:
            self.assertTrue(item['completion_status'])

    # --- COMPLETION TESTS ---

    def test_complete_activity_success(self):
        """Parent can mark an assigned activity as completed with valid score and notes."""
        self.authenticate_user(self.parent1)
        log = ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_sensory,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.ASSIGNED,
            completion_status=False
        )

        payload = {
            'completed': True,
            'score': 85,
            'notes': 'Child stayed calm for 15 minutes, showed great focus.'
        }
        response = self.client.put(f'/api/v1/activity-logs/{log.id}/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

        # Verify DB record
        log.refresh_from_db()
        self.assertTrue(log.completion_status)
        self.assertEqual(log.assignment_status, 'COMPLETED')
        self.assertEqual(log.score, 85)
        self.assertIsNotNone(log.completed_at)
        self.assertEqual(log.notes, 'Child stayed calm for 15 minutes, showed great focus.')

    def test_complete_activity_invalid_score_rejected(self):
        """Completing an activity with score > 100 or < 0 fails with validation error."""
        self.authenticate_user(self.parent1)
        log = ActivityLog.objects.create(
            child=self.child1,
            activity=self.activity_sensory,
            assigned_by=self.parent1
        )

        # Test score > 100
        res_high = self.client.put(f'/api/v1/activity-logs/{log.id}/', {'completed': True, 'score': 120}, format='json')
        self.assertEqual(res_high.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res_high.data['success'])

        # Test score < 0
        res_low = self.client.put(f'/api/v1/activity-logs/{log.id}/', {'completed': True, 'score': -10}, format='json')
        self.assertEqual(res_low.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res_low.data['success'])

    def test_parent_cannot_complete_other_parents_activity_log(self):
        """Parent 1 cannot modify or complete an activity log belonging to Parent 2's child."""
        self.authenticate_user(self.parent1)
        log_parent2 = ActivityLog.objects.create(
            child=self.child2,
            activity=self.activity_sensory,
            assigned_by=self.parent2,
            completion_status=False
        )

        payload = {'completed': True, 'score': 90}
        response = self.client.put(f'/api/v1/activity-logs/{log_parent2.id}/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

        # Verify log_parent2 is unchanged
        log_parent2.refresh_from_db()
        self.assertFalse(log_parent2.completion_status)
        self.assertIsNone(log_parent2.score)

    def test_specialist_can_assign_and_complete_for_assigned_child(self):
        """Approved specialist can assign and complete activities for linked child."""
        self.authenticate_user(self.specialist)

        # 1. Specialist assigns activity
        assign_payload = {
            'child_id': self.child1.id,
            'activity_id': self.activity_comm.id,
            'notes': 'Clinical therapy session exercise'
        }
        res_assign = self.client.post('/api/v1/activity-logs/', assign_payload, format='json')
        self.assertEqual(res_assign.status_code, status.HTTP_201_CREATED)
        log_id = res_assign.data['data']['id']

        # 2. Specialist completes activity
        comp_payload = {
            'completed': True,
            'score': 92,
            'notes': 'High engagement and responsive verbal cues.'
        }
        res_comp = self.client.put(f'/api/v1/activity-logs/{log_id}/', comp_payload, format='json')
        self.assertEqual(res_comp.status_code, status.HTTP_200_OK)

        db_log = ActivityLog.objects.get(pk=log_id)
        self.assertTrue(db_log.completion_status)
        self.assertEqual(db_log.score, 92)


class BehaviorLoggingModuleTests(TestCase):
    """
    Week 8: Behavior Logging Module Automated Test Suite
    Covers Create, Read, Update, Delete, Ownership Authorization, Validation, and Filtering.
    """
    def setUp(self):
        self.client = APIClient()

        # Parent 1 and Child 1
        self.parent1 = User.objects.create_user(
            username='fatima_parent',
            email='fatima.parent@example.com',
            password='Password123!',
            first_name='Fatima',
            last_name='Al-Zahrani',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Rayan',
            date_of_birth=date(2019, 5, 20),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Mild sensory overload in crowded spaces',
            sensory_notes='Calmed by gentle deep pressure'
        )

        # Parent 2 and Child 2 (for authorization / IDOR testing)
        self.parent2 = User.objects.create_user(
            username='khalid_parent',
            email='khalid.parent@example.com',
            password='Password123!',
            first_name='Khalid',
            last_name='Mansour',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Sami',
            date_of_birth=date(2018, 9, 12),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Speech delay',
            sensory_notes='Sensitive to bright lights'
        )

        # Specialist with approved assignment to Child 1
        self.specialist = User.objects.create_user(
            username='dr_nora',
            email='dr.nora@specialist.com',
            password='Password123!',
            first_name='Nora',
            last_name='Al-Ghamdi',
            role=User.Role.SPECIALIST
        )
        self.assignment = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # Sample baseline behavior logs
        self.log_child1 = BehaviorLog.objects.create(
            child=self.child1,
            behavior_type=BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
            observation='Sensory overload during grocery shopping',
            event_description='Child covered ears and sat on floor when public announcement sounded.',
            trigger_description='Loud supermarket intercom chime',
            intensity=3,
            intervention_used='Offered noise-cancelling headphones and weighted lap pad.',
            timestamp=timezone.now() - timedelta(days=2)
        )

        self.log_child2 = BehaviorLog.objects.create(
            child=self.child2,
            behavior_type=BehaviorLog.BehaviorType.MELTDOWN,
            observation='Meltdown when leaving playground',
            event_description='Child cried intensely and refused to walk to the car.',
            trigger_description='Unexpected end to outdoor playtime',
            intensity=5,
            intervention_used='Visual timer countdown and calming story.',
            timestamp=timezone.now() - timedelta(days=1)
        )

    def authenticate_user(self, user):
        """Helper to generate JWT and attach Bearer header."""
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        return token

    # --- 1. CREATE TESTS ---

    def test_add_behavior_log_valid_data(self):
        """Parent can successfully record a behavior observation for their child."""
        self.authenticate_user(self.parent1)
        payload = {
            'observation': 'Repetitive hand flapping when excited',
            'event_description': 'Child flapped hands rapidly for 3 minutes after building lego tower.',
            'behavior_type': 'STIMMING',
            'intensity': 'Low',
            'trigger_description': 'Positive sensory excitation from building blocks',
            'intervention_used': 'Encouraged expression and joined in celebration.',
            'timestamp': (timezone.now() - timedelta(hours=1)).isoformat()
        }

        response = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            payload,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['observation'], 'Repetitive hand flapping when excited')
        self.assertEqual(response.data['data']['intensity'], 1)
        self.assertEqual(response.data['data']['intensity_level'], 'Low')

        # Verify DB persistence
        created_id = response.data['data']['id']
        db_log = BehaviorLog.objects.get(pk=created_id)
        self.assertEqual(db_log.child_id, self.child1.id)
        self.assertEqual(db_log.intensity, 1)

    def test_add_behavior_log_numeric_intensity(self):
        """Parent can record behavior log specifying numeric intensity (1-5)."""
        self.authenticate_user(self.parent1)
        payload = {
            'observation': 'Tantrum during bedtime transition',
            'event_description': 'Child threw pajamas and refused to get into bed for 20 minutes.',
            'intensity': 4,
            'behavior_type': 'TANTRUM',
            'timestamp': timezone.now().isoformat()
        }
        response = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            payload,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['intensity'], 4)
        self.assertEqual(response.data['data']['intensity_level'], 'High')

    def test_add_behavior_log_invalid_data_rejected(self):
        """Validates that empty observations, short descriptions, invalid intensity, or future dates are rejected with 400."""
        self.authenticate_user(self.parent1)

        # 1. Observation too short (< 3 chars)
        res_short_obs = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'ab', 'event_description': 'Valid event description here.', 'intensity': 3},
            format='json'
        )
        self.assertEqual(res_short_obs.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res_short_obs.data['success'])

        # 2. Missing event description
        res_missing_event = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'Valid observation title', 'event_description': '', 'intensity': 3},
            format='json'
        )
        self.assertEqual(res_missing_event.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Invalid intensity rating (> 5)
        res_bad_intensity = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'Valid observation', 'event_description': 'Valid description', 'intensity': 10},
            format='json'
        )
        self.assertEqual(res_bad_intensity.status_code, status.HTTP_400_BAD_REQUEST)

        # 4. Invalid intensity string
        res_bad_text_intensity = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'Valid observation', 'event_description': 'Valid description', 'intensity': 'ExtremeDangerous'},
            format='json'
        )
        self.assertEqual(res_bad_text_intensity.status_code, status.HTTP_400_BAD_REQUEST)

        # 5. Future timestamp rejected
        future_time = (timezone.now() + timedelta(days=2)).isoformat()
        res_future = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'Future event', 'event_description': 'This has not happened yet.', 'intensity': 2, 'timestamp': future_time},
            format='json'
        )
        self.assertEqual(res_future.status_code, status.HTTP_400_BAD_REQUEST)

    # --- 2. READ TESTS ---

    def test_view_child_behavior_history(self):
        """Parent can view the chronological behavior log history for their child."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertGreaterEqual(len(response.data['data']), 1)
        self.assertIn('meta', response.data)
        self.assertEqual(response.data['meta']['child_id'], self.child1.id)

    def test_view_individual_behavior_log(self):
        """Parent can retrieve an individual behavior observation log by ID."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/behavior-logs/{self.log_child1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['id'], self.log_child1.id)
        self.assertEqual(response.data['data']['observation'], self.log_child1.observation)

    def test_view_nonexistent_behavior_log_returns_404(self):
        """Requesting a non-existent behavior log ID returns 404 Not Found."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/behavior-logs/99999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(response.data['success'])

    # --- 3. UPDATE TESTS ---

    def test_edit_behavior_record(self):
        """Parent can update an existing behavior log record."""
        self.authenticate_user(self.parent1)
        update_payload = {
            'observation': 'Updated observation title',
            'event_description': 'Updated narrative with additional clinical details.',
            'intensity': 'High',
            'trigger_description': 'Verified specific sound trigger',
            'intervention_used': 'Noise cancelling headphones for 10 minutes'
        }
        response = self.client.put(
            f'/api/v1/behavior-logs/{self.log_child1.id}/',
            update_payload,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

        self.log_child1.refresh_from_db()
        self.assertEqual(self.log_child1.observation, 'Updated observation title')
        self.assertEqual(self.log_child1.intensity, 5)

    def test_edit_behavior_record_invalid_rejected(self):
        """Editing with invalid intensity is rejected with 400 Bad Request."""
        self.authenticate_user(self.parent1)
        response = self.client.put(
            f'/api/v1/behavior-logs/{self.log_child1.id}/',
            {'observation': 'Valid title', 'event_description': 'Valid description', 'intensity': -5},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    # --- 4. DELETE TESTS ---

    def test_delete_behavior_record(self):
        """Parent can delete a behavior observation for their child."""
        self.authenticate_user(self.parent1)
        response = self.client.delete(f'/api/v1/behavior-logs/{self.log_child1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

        # Verify deletion in DB
        self.assertFalse(BehaviorLog.objects.filter(pk=self.log_child1.id).exists())

    # --- 5. AUTHORIZATION & RBAC TESTS ---

    def test_parent_cannot_view_another_parents_child_behavior_logs(self):
        """Parent 1 attempting to view behavior history of Parent 2's child is rejected with 403."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/behavior-logs/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_parent_cannot_log_behavior_for_another_parents_child(self):
        """Parent 1 attempting to post behavior log for Parent 2's child is rejected with 403."""
        self.authenticate_user(self.parent1)
        payload = {
            'observation': 'Unauthorized observation',
            'event_description': 'Attempting unauthorized observation for child 2.',
            'intensity': 3
        }
        response = self.client.post(
            f'/api/v1/children/{self.child2.id}/behavior-logs/',
            payload,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])

    def test_parent_cannot_update_or_delete_another_parents_behavior_log(self):
        """Parent 1 cannot edit or delete Parent 2's child behavior log."""
        self.authenticate_user(self.parent1)

        # Attempt edit
        res_put = self.client.put(
            f'/api/v1/behavior-logs/{self.log_child2.id}/',
            {'observation': 'Tampered title', 'event_description': 'Tampered description', 'intensity': 1},
            format='json'
        )
        self.assertEqual(res_put.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(res_put.data['success'])

        # Attempt delete
        res_del = self.client.delete(f'/api/v1/behavior-logs/{self.log_child2.id}/')
        self.assertEqual(res_del.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(res_del.data['success'])

        # Verify log_child2 remains intact
        self.assertTrue(BehaviorLog.objects.filter(pk=self.log_child2.id).exists())

    def test_unauthenticated_requests_rejected(self):
        """Unauthenticated requests are rejected with 401 Unauthorized."""
        self.client.credentials()  # Clear auth

        res_list = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/')
        self.assertEqual(res_list.status_code, status.HTTP_401_UNAUTHORIZED)

        res_post = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            {'observation': 'No auth', 'event_description': 'No auth event', 'intensity': 1},
            format='json'
        )
        self.assertEqual(res_post.status_code, status.HTTP_401_UNAUTHORIZED)

        res_detail = self.client.get(f'/api/v1/behavior-logs/{self.log_child1.id}/')
        self.assertEqual(res_detail.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_specialist_can_view_and_log_for_assigned_child(self):
        """Approved specialist can view and record behavior observation for linked child."""
        self.authenticate_user(self.specialist)

        # 1. Specialist logs observation
        payload = {
            'observation': 'Sensory overload during speech therapy exercise',
            'event_description': 'Child became restless after 10 minutes of verbal prompts.',
            'intensity': 'Medium',
            'behavior_type': 'SENSORY_OVERLOAD'
        }
        res_post = self.client.post(
            f'/api/v1/children/{self.child1.id}/behavior-logs/',
            payload,
            format='json'
        )
        self.assertEqual(res_post.status_code, status.HTTP_201_CREATED)

        # 2. Specialist views list
        res_list = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/')
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(res_list.data['data']), 2)

    # --- 6. FILTERING TESTS ---

    def test_filter_behavior_logs_by_intensity(self):
        """Filtering behavior logs by intensity returns only matching records."""
        self.authenticate_user(self.parent1)

        # Create low and high intensity logs for child 1
        BehaviorLog.objects.create(
            child=self.child1,
            observation='Mild stimming',
            event_description='Gentle rocking in chair.',
            intensity=1,
            timestamp=timezone.now()
        )
        BehaviorLog.objects.create(
            child=self.child1,
            observation='Severe meltdown',
            event_description='Intense crying and kicking.',
            intensity=5,
            timestamp=timezone.now()
        )

        # Filter by intensity=high (should match intensity 5)
        res_high = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/?intensity=high')
        self.assertEqual(res_high.status_code, status.HTTP_200_OK)
        for item in res_high.data['data']:
            self.assertIn(item['intensity'], [4, 5])

        # Filter by intensity=low (should match intensity 1)
        res_low = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/?intensity=low')
        self.assertEqual(res_low.status_code, status.HTTP_200_OK)
        for item in res_low.data['data']:
            self.assertIn(item['intensity'], [1, 2])

    def test_filter_behavior_logs_by_date(self):
        """Filtering behavior logs by date returns records matching that observation day."""
        self.authenticate_user(self.parent1)

        target_date = (timezone.now() - timedelta(days=5)).date()
        target_timestamp = timezone.now() - timedelta(days=5)

        BehaviorLog.objects.create(
            child=self.child1,
            observation='Specific day observation',
            event_description='Event on target date.',
            intensity=3,
            timestamp=target_timestamp
        )

        date_str = target_date.strftime('%Y-%m-%d')
        response = self.client.get(f'/api/v1/children/{self.child1.id}/behavior-logs/?date={date_str}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['observation'], 'Specific day observation')


class AIAssistantModuleTests(TestCase):
    """
    Week 9: AI Assistant & Generative AI Integration Test Suite
    Covers:
      - Endpoint authentication guards (401 on unauthenticated requests)
      - Strict ownership authorization (Parent can only chat for their own child, 403 on other parent's child)
      - Input validation (empty message, short message, invalid child_id)
      - Non-existent child handling (404)
      - AI Chat processing, sanitized child context snapshot, and database persistence in AIInteraction
      - Mandatory medical and non-clinical disclaimer in API response
      - AI History retrieval with child_id filtering and ownership isolation
      - Specialist authorization: assigned specialists can chat, unassigned specialists are rejected
    """
    def setUp(self):
        self.client = APIClient()

        # Parent 1 + Child 1
        self.parent1 = User.objects.create_user(
            username='ai_parent_fatima',
            email='ai_fatima@example.com',
            password='Password123!',
            first_name='Fatima',
            last_name='Zahra',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Tariq',
            date_of_birth=date(2018, 6, 15),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Emerging verbal skills with visual cue support',
            sensory_notes='Sensitive to sudden loud noises and fluorescent lights'
        )

        # Parent 2 + Child 2 (for authorization isolation)
        self.parent2 = User.objects.create_user(
            username='ai_parent_omar',
            email='ai_omar@example.com',
            password='Password123!',
            first_name='Omar',
            last_name='Farooq',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Layla',
            date_of_birth=date(2019, 4, 10),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Mild sensory sensitivity',
            sensory_notes='Prefers dim rooms and tactile fidgets'
        )

        # Specialist assigned to Child 1
        self.specialist = User.objects.create_user(
            username='ai_spec_mona',
            email='ai_mona@specialist.com',
            password='Password123!',
            first_name='Mona',
            last_name='Hassan',
            role=User.Role.SPECIALIST
        )
        self.assignment = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # Pre-seed behavior logs and activity logs for Child 1 to verify context gathering
        BehaviorLog.objects.create(
            child=self.child1,
            observation='Sensory overload during vacuuming',
            event_description='Child covered ears and curled up under table.',
            intensity=4,
            timestamp=timezone.now() - timedelta(days=1)
        )

    def authenticate_user(self, user):
        """Helper to generate JWT and attach Bearer header."""
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        return token

    # --- 1. AUTHENTICATION TESTS ---

    def test_unauthenticated_chat_rejected(self):
        """Unauthenticated POST to /api/v1/ai/chat/ is rejected with 401."""
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': 'How can I help my child transition to sleep?'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_history_rejected(self):
        """Unauthenticated GET to /api/v1/ai/history/ is rejected with 401."""
        response = self.client.get(f'/api/v1/ai/history/?child_id={self.child1.id}')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # --- 2. AUTHORIZATION TESTS ---

    def test_parent_cannot_chat_for_another_parents_child(self):
        """Parent 1 cannot invoke AI assistant using Parent 2's child ID (403 Forbidden)."""
        self.authenticate_user(self.parent1)
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child2.id,
            'message': 'My child refuses to wear certain fabrics.'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(response.data['success'])
        self.assertEqual(AIInteraction.objects.count(), 0)

    def test_parent_cannot_view_history_for_another_parents_child(self):
        """Parent 1 cannot view AI history for Parent 2's child (403 Forbidden)."""
        # Pre-seed interaction for child 2
        AIInteraction.objects.create(
            parent=self.parent2,
            child=self.child2,
            parent_query='How to handle bedtime anxiety?',
            ai_response='Use a calm visual routine schedule.'
        )
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/ai/history/?child_id={self.child2.id}')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # --- 3. INPUT VALIDATION TESTS ---

    def test_chat_rejects_empty_or_too_short_message(self):
        """Rejects empty messages or messages below 5 characters with 400 Bad Request."""
        self.authenticate_user(self.parent1)

        # Empty message
        res_empty = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': ''
        }, format='json')
        self.assertEqual(res_empty.status_code, status.HTTP_400_BAD_REQUEST)

        # Too short (< 5 chars)
        res_short = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': 'Hi'
        }, format='json')
        self.assertEqual(res_short.status_code, status.HTTP_400_BAD_REQUEST)

    def test_chat_rejects_missing_child_id(self):
        """Rejects request with missing or invalid child_id with 400 Bad Request."""
        self.authenticate_user(self.parent1)
        res = self.client.post('/api/v1/ai/chat/', {
            'message': 'What can I do when my child is sensory overwhelmed?'
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_chat_rejects_nonexistent_child(self):
        """Rejects request for non-existent child ID with 404 Not Found."""
        self.authenticate_user(self.parent1)
        res = self.client.post('/api/v1/ai/chat/', {
            'child_id': 99999,
            'message': 'Help with bedtime transition routine.'
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    # --- 4. SUCCESSFUL CHAT & INTERACTION PERSISTENCE ---

    def test_parent_can_chat_for_own_child_successfully(self):
        """Parent 1 submits valid query; receives AI response with disclaimer and persists interaction."""
        self.authenticate_user(self.parent1)
        query_text = 'Tariq became upset during transition from playground to car. What calming strategies can I try?'
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': query_text
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        data = response.data['data']

        # Verify fields in response envelope
        self.assertIn('ai_response', data)
        self.assertGreater(len(data['ai_response']), 20)
        self.assertIn('disclaimer', data)
        self.assertIn('not a substitute for professional medical', data['disclaimer'].lower())
        self.assertEqual(data['child_id'], self.child1.id)
        self.assertEqual(data['parent_query'], query_text)

        # Verify interaction persisted in DB
        db_interaction = AIInteraction.objects.filter(parent=self.parent1, child=self.child1).first()
        self.assertIsNotNone(db_interaction)
        self.assertEqual(db_interaction.parent_query, query_text)
        self.assertEqual(db_interaction.ai_response, data['ai_response'])
        self.assertIn('child_name', db_interaction.child_context_snapshot)
        self.assertEqual(db_interaction.child_context_snapshot['child_name'], 'Tariq')

    def test_interaction_persists_sanitized_child_context(self):
        """Stored interaction includes sanitized context snapshot with age, diagnosis, and sensory notes."""
        self.authenticate_user(self.parent1)
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': 'Suggestions for sensory room setup at home?'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        interaction = AIInteraction.objects.filter(parent=self.parent1).latest('id')
        snapshot = interaction.child_context_snapshot
        self.assertEqual(snapshot['child_name'], 'Tariq')
        self.assertIn('sensory_triggers_and_preferences', snapshot)
        self.assertIn('recent_behavior_observations', snapshot)

    # --- 5. INTERACTION HISTORY TESTS ---

    def test_parent_can_view_interaction_history(self):
        """Parent can retrieve previous AI consultations for their child in chronological order."""
        self.authenticate_user(self.parent1)

        # Create two interactions
        first = AIInteraction.objects.create(
            parent=self.parent1,
            child=self.child1,
            parent_query='First query about bedtime routine',
            ai_response='First response suggesting visual bedtime schedule.'
        )
        second = AIInteraction.objects.create(
            parent=self.parent1,
            child=self.child1,
            parent_query='Second query about noise sensitivity',
            ai_response='Second response suggesting soft earmuffs.'
        )

        response = self.client.get(f'/api/v1/ai/history/?child_id={self.child1.id}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        items = response.data['data']
        self.assertEqual(len(items), 2)
        # Most recent first
        self.assertEqual(items[0]['id'], second.id)
        self.assertEqual(items[1]['id'], first.id)
        self.assertEqual(items[0]['parent_query'], 'Second query about noise sensitivity')

    def test_parent_history_isolated_from_other_users(self):
        """Parent 1 only sees their own interactions in history list."""
        AIInteraction.objects.create(
            parent=self.parent2,
            child=self.child2,
            parent_query='Omar query about food texture',
            ai_response='Omar response'
        )
        AIInteraction.objects.create(
            parent=self.parent1,
            child=self.child1,
            parent_query='Fatima query about sensory toy',
            ai_response='Fatima response'
        )

        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/ai/history/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['parent_query'], 'Fatima query about sensory toy')

    # --- 6. SPECIALIST ACCESS TESTS ---

    def test_assigned_specialist_can_chat_for_child(self):
        """Specialist approved for a child can consult the AI assistant for that child."""
        self.authenticate_user(self.specialist)
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child1.id,
            'message': 'Recommending classroom focus exercises for a child with level 2 ASD.'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

    def test_unassigned_specialist_cannot_chat_for_child(self):
        """Specialist not assigned to Child 2 is rejected with 403 Forbidden."""
        self.authenticate_user(self.specialist)
        response = self.client.post('/api/v1/ai/chat/', {
            'child_id': self.child2.id,
            'message': 'Attempting unauthorized guidance request.'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # --- 7. OPENROUTER & SERVICE DISCOVERY TESTS ---

    def test_ai_index_service_discovery_returns_openrouter_configuration(self):
        """GET /api/v1/ai/ returns OpenRouter provider, free model, and required disclaimer."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/ai/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        data = response.data['data']
        self.assertEqual(data['provider'], 'openrouter')
        self.assertIn('free', data['model'])
        self.assertEqual(data['status'], 'operational')
        self.assertTrue(data['disclaimer_required'])


# ==============================================================================
# WEEK 11: PROGRESS ANALYTICS MODULE TESTS
# ==============================================================================
class ProgressAnalyticsModuleTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Parents & Children
        self.parent1 = User.objects.create_user(
            username='parent_sarah_analytics',
            email='sarah.analytics@example.com',
            password='Password123!',
            first_name='Sarah',
            last_name='Al-Mansoor',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Yousef',
            date_of_birth=date(2019, 4, 10),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Moderate speech delay',
            sensory_notes='Sensitive to loud blenders'
        )

        self.parent2 = User.objects.create_user(
            username='parent_tariq_analytics',
            email='tariq.analytics@example.com',
            password='Password123!',
            first_name='Tariq',
            last_name='Fahad',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Laila',
            date_of_birth=date(2020, 1, 15),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Verbal',
            sensory_notes='Prefers quiet lighting'
        )

        # 2. Specialist
        self.specialist = User.objects.create_user(
            username='dr_nasser_analytics',
            email='dr.nasser@example.com',
            password='SpecialistPassword123!',
            first_name='Nasser',
            last_name='Al-Otaibi',
            role=User.Role.SPECIALIST
        )
        SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # 3. Activities & Logs for Child 1
        self.act1 = Activity.objects.create(
            title='Sensory Squish Ball',
            category=Activity.Category.SENSORY,
            description='Tactile compression exercise',
            difficulty=Activity.Difficulty.EASY,
            learning_objectives='Sensory calming'
        )
        self.act2 = Activity.objects.create(
            title='Turn-Taking Board Game',
            category=Activity.Category.SOCIAL,
            description='Interactive peer play',
            difficulty=Activity.Difficulty.MEDIUM,
            learning_objectives='Social communication'
        )

        now = timezone.now()
        ActivityLog.objects.create(
            child=self.child1,
            activity=self.act1,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=90,
            completed_at=now - timedelta(days=2)
        )
        ActivityLog.objects.create(
            child=self.child1,
            activity=self.act2,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=80,
            completed_at=now - timedelta(days=5)
        )
        ActivityLog.objects.create(
            child=self.child1,
            activity=self.act1,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.ASSIGNED,
            completion_status=False,
            score=None,
            assigned_at=now - timedelta(days=1)
        )

        # 4. Behaviors for Child 1
        BehaviorLog.objects.create(
            child=self.child1,
            behavior_type=BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
            observation='Auditory discomfort in kitchen',
            event_description='Covered ears when vacuum started',
            trigger_description='Loud vacuum cleaner',
            intensity=3,
            intervention_used='Noise cancelling headphones',
            timestamp=now - timedelta(days=3)
        )
        BehaviorLog.objects.create(
            child=self.child1,
            behavior_type=BehaviorLog.BehaviorType.POSITIVE_ENGAGEMENT,
            observation='Calm block building',
            event_description='Engaged in quiet play for 25 minutes',
            trigger_description='Predictable afternoon visual timer',
            intensity=1,
            intervention_used='Praise and visual schedule',
            timestamp=now - timedelta(days=1)
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_unauthenticated_request_rejected(self):
        """Unauthenticated request to analytics endpoint returns 401 Unauthorized."""
        response = self.client.get(f'/api/v1/children/{self.child1.id}/analytics/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_parent_can_fetch_own_child_analytics(self):
        """Parent can successfully query structured analytics for their child."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child1.id}/analytics/?days=30')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

        data = response.data['data']
        self.assertEqual(data['child']['name'], 'Yousef')
        self.assertEqual(data['activities_summary']['total_assigned'], 3)
        self.assertEqual(data['activities_summary']['total_completed'], 2)
        self.assertEqual(data['activities_summary']['completion_rate'], 66.7)
        self.assertEqual(data['activities_summary']['average_score'], 85.0)

        # Behaviors
        self.assertEqual(data['behaviors_summary']['total_incidents'], 2)
        self.assertEqual(data['behaviors_summary']['average_intensity'], 2.0)
        self.assertEqual(data['behaviors_summary']['intensity_distribution']['low'], 1)
        self.assertEqual(data['behaviors_summary']['intensity_distribution']['medium'], 1)
        self.assertEqual(data['behaviors_summary']['intensity_distribution']['high'], 0)

        # Trend
        self.assertIn('status', data['developmental_trend'])
        self.assertIn('narrative', data['developmental_trend'])

    def test_parent_cannot_fetch_other_child_analytics_idor(self):
        """Parent 1 cannot fetch analytics for Parent 2's child (403 Forbidden)."""
        self.authenticate_user(self.parent1)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/analytics/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_assigned_specialist_can_fetch_child_analytics(self):
        """Approved specialist can query analytics for linked child."""
        self.authenticate_user(self.specialist)
        response = self.client.get(f'/api/v1/children/{self.child1.id}/analytics/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

    def test_unassigned_specialist_cannot_fetch_child_analytics(self):
        """Specialist not linked to Child 2 gets 403 Forbidden."""
        self.authenticate_user(self.specialist)
        response = self.client.get(f'/api/v1/children/{self.child2.id}/analytics/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_analytics_summary_endpoint(self):
        """Parent can query multi-child summary statistics via /api/v1/analytics/summary/."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/analytics/summary/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['total_children'], 1)
        self.assertEqual(response.data['data']['children'][0]['child_name'], 'Yousef')


# ==============================================================================
# WEEK 12: PROGRESS REPORTS MODULE TESTS
# ==============================================================================
class ProgressReportsModuleTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Users
        self.parent1 = User.objects.create_user(
            username='parent_amal_report',
            email='amal.report@example.com',
            password='Password123!',
            first_name='Amal',
            last_name='Al-Shehri',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Saad',
            date_of_birth=date(2017, 8, 22),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Verbal, high functioning',
            sensory_notes='Enjoys deep pressure'
        )

        self.parent2 = User.objects.create_user(
            username='parent_khaled_report',
            email='khaled.report@example.com',
            password='Password123!',
            first_name='Khaled',
            last_name='Saeed',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Majed',
            date_of_birth=date(2019, 2, 11),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Emerging speech',
            sensory_notes='Visual sensitivity'
        )

        self.specialist = User.objects.create_user(
            username='dr_reem_report',
            email='dr.reem@example.com',
            password='SpecialistPassword123!',
            first_name='Reem',
            last_name='Al-Dosari',
            role=User.Role.SPECIALIST
        )
        SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # Activity and behavior logs for Saad
        act = Activity.objects.create(
            title='Visual Emotion Flashcards',
            category=Activity.Category.COMMUNICATION,
            description='Recognizing feelings',
            difficulty=Activity.Difficulty.EASY,
            learning_objectives='Emotion identification'
        )
        ActivityLog.objects.create(
            child=self.child1,
            activity=act,
            assigned_by=self.parent1,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=95,
            completed_at=timezone.now() - timedelta(days=2)
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_parent_can_generate_progress_report(self):
        """Parent generates a structured progress report synthesizing milestones and behaviors."""
        self.authenticate_user(self.parent1)
        payload = {
            "reporting_period": "Monthly Progress: November 2026",
            "qualitative_notes": "Saad displayed noticeable enthusiasm during emotion flashcards.",
            "days": 30
        }
        response = self.client.post(f'/api/v1/children/{self.child1.id}/reports/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])

        report_data = response.data['data']
        self.assertEqual(report_data['child_name'], 'Saad')
        self.assertEqual(report_data['reporting_period'], 'Monthly Progress: November 2026')
        self.assertIn("Developmental Progress Report: Saad", report_data['report_content'])
        self.assertIn("Saad displayed noticeable enthusiasm", report_data['report_content'])
        self.assertIn("activities", report_data['summary_metrics'])

    def test_report_validation_rejects_empty_reporting_period(self):
        """Report generation fails when reporting_period is missing or too short."""
        self.authenticate_user(self.parent1)
        response = self.client.post(f'/api/v1/children/{self.child1.id}/reports/', {
            "reporting_period": " "
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_parent_cannot_generate_report_for_unowned_child(self):
        """Parent 1 cannot generate a report for Parent 2's child (403 Forbidden)."""
        self.authenticate_user(self.parent1)
        response = self.client.post(f'/api/v1/children/{self.child2.id}/reports/', {
            "reporting_period": "Unauthorized Monthly Report"
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_parent_can_list_and_retrieve_reports(self):
        """Parent can list reports for their child and fetch single report detail."""
        self.authenticate_user(self.parent1)
        # Create a report
        create_res = self.client.post(f'/api/v1/children/{self.child1.id}/reports/', {
            "reporting_period": "Weekly Report 1"
        }, format='json')
        report_id = create_res.data['data']['id']

        # List child reports
        list_res = self.client.get(f'/api/v1/children/{self.child1.id}/reports/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data['data']), 1)

        # Retrieve single report
        detail_res = self.client.get(f'/api/v1/reports/{report_id}/')
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_res.data['data']['id'], report_id)

    def test_parent_can_delete_own_report(self):
        """Parent can delete a previously generated progress report."""
        self.authenticate_user(self.parent1)
        create_res = self.client.post(f'/api/v1/children/{self.child1.id}/reports/', {
            "reporting_period": "Temporary Draft Report"
        }, format='json')
        report_id = create_res.data['data']['id']

        del_res = self.client.delete(f'/api/v1/reports/{report_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertFalse(Report.objects.filter(pk=report_id).exists())

    def test_specialist_cannot_delete_report(self):
        """Specialist linked to child cannot delete parent's progress reports (403 Forbidden)."""
        self.authenticate_user(self.parent1)
        create_res = self.client.post(f'/api/v1/children/{self.child1.id}/reports/', {
            "reporting_period": "Specialist Read Only Test"
        }, format='json')
        report_id = create_res.data['data']['id']

        self.authenticate_user(self.specialist)
        del_res = self.client.delete(f'/api/v1/reports/{report_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)


# ==============================================================================
# WEEK 13: SPECIALIST DASHBOARD & CASELOAD MANAGEMENT TESTS
# ==============================================================================
class SpecialistDashboardModuleTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Specialist User
        self.specialist = User.objects.create_user(
            username='dr_khalid_dash_test',
            email='dr.khalid.dash@example.com',
            password='SpecialistPassword123!',
            first_name='Dr. Khalid',
            last_name='Al-Ghamdi',
            role=User.Role.SPECIALIST,
            profile_metadata={
                'role_title': 'Lead ASD Therapist',
                'specialization': 'Sensory Integration & Behavior',
                'clinic': 'Child Growth Rehabilitation Center',
                'license_number': 'KSA-MED-9921'
            }
        )

        # 2. Parent 1 & Child 1
        self.parent1 = User.objects.create_user(
            username='parent_ahmed_dash',
            email='ahmed.dash@example.com',
            password='ParentPassword123!',
            first_name='Ahmed',
            last_name='Al-Mansoor',
            role=User.Role.PARENT
        )
        self.child1 = Child.objects.create(
            parent=self.parent1,
            name='Rayan',
            date_of_birth=date(2018, 5, 20),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_1,
            developmental_level='Verbal with minor social delays',
            sensory_notes='Auditory sensitivity'
        )

        # 3. Parent 2 & Child 2 (for unauthorized access testing)
        self.parent2 = User.objects.create_user(
            username='parent_sultan_dash',
            email='sultan.dash@example.com',
            password='ParentPassword123!',
            first_name='Sultan',
            last_name='Al-Otaibi',
            role=User.Role.PARENT
        )
        self.child2 = Child.objects.create(
            parent=self.parent2,
            name='Bader',
            date_of_birth=date(2019, 11, 2),
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            developmental_level='Moderate speech delay',
            sensory_notes='Tactile sensitivity'
        )

        # Approved link for Child 1
        self.approved_assignment = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child1,
            is_approved=True
        )

        # Seed activity and behavior for Child 1
        act = Activity.objects.create(
            title='Sensory Calm Routine',
            category=Activity.Category.SENSORY,
            description='Deep pressure exercise',
            difficulty=Activity.Difficulty.EASY,
            learning_objectives='Sensory regulation'
        )
        ActivityLog.objects.create(
            child=self.child1,
            activity=act,
            assigned_by=self.specialist,
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=90,
            completed_at=timezone.now() - timedelta(days=1)
        )
        BehaviorLog.objects.create(
            child=self.child1,
            behavior_type=BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
            observation='Sensory overload in lunch hall',
            event_description='High volume triggered crying',
            trigger_description='Crowded room noise',
            intensity=4,
            intervention_used='Noise cancelling headphones',
            timestamp=timezone.now() - timedelta(days=2)
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_specialist_can_access_dashboard(self):
        """Specialist retrieves full clinical dashboard summary with KPIs and student roster."""
        self.authenticate_user(self.specialist)
        response = self.client.get('/api/v1/specialist/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])

        data = response.data['data']
        self.assertEqual(data['specialist']['email'], self.specialist.email)
        self.assertEqual(data['kpis']['active_students_count'], 1)
        self.assertEqual(data['kpis']['pending_links_count'], 0)
        self.assertEqual(data['kpis']['high_intensity_alerts_14d'], 1)

        # Caseload roster check
        roster = data['caseload_students']
        self.assertEqual(len(roster), 1)
        self.assertEqual(roster[0]['child_name'], 'Rayan')
        self.assertEqual(roster[0]['metrics']['activities_completed'], 1)

        # Recent alerts check
        alerts = data['recent_behavior_alerts']
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]['intensity'], 4)

    def test_parent_cannot_access_specialist_dashboard(self):
        """Parents attempting to access specialist dashboard are rejected with 403 Forbidden."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/specialist/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_specialists_directory_returns_active_specialists(self):
        """Authenticated users can query the verified specialists directory."""
        self.authenticate_user(self.parent1)
        response = self.client.get('/api/v1/specialists/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertTrue(len(response.data['data']) >= 1)
        specialist_record = next(s for s in response.data['data'] if s['email'] == self.specialist.email)
        self.assertEqual(specialist_record['specialization'], 'Sensory Integration & Behavior')
        self.assertEqual(specialist_record['clinic'], 'Child Growth Rehabilitation Center')

    def test_parent_can_assign_specialist_to_child(self):
        """Parent directly authorizes a specialist for their child (granted with is_approved=True)."""
        self.authenticate_user(self.parent2)
        response = self.client.post('/api/v1/specialist/assignments/', {
            'child_id': self.child2.id,
            'specialist_id': self.specialist.id
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertTrue(response.data['data']['is_approved'])

    def test_specialist_can_request_child_link(self):
        """Specialist requests child link (granted as pending is_approved=False)."""
        self.authenticate_user(self.specialist)
        response = self.client.post('/api/v1/specialist/assignments/', {
            'child_id': self.child2.id,
            'specialist_id': self.specialist.id
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data['data']['is_approved'])

    def test_parent_can_approve_pending_assignment(self):
        """Parent approves a pending link request for their child."""
        # Create pending link
        pending = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child2,
            is_approved=False
        )
        self.authenticate_user(self.parent2)
        response = self.client.post(f'/api/v1/specialist/assignments/{pending.id}/approve/', {
            'is_approved': True
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['data']['is_approved'])

    def test_unauthorized_parent_cannot_approve_other_assignment(self):
        """Parent 1 cannot approve an assignment for Parent 2's child (403 Forbidden)."""
        pending = SpecialistChildAssignment.objects.create(
            specialist=self.specialist,
            child=self.child2,
            is_approved=False
        )
        self.authenticate_user(self.parent1)
        response = self.client.post(f'/api/v1/specialist/assignments/{pending.id}/approve/', {
            'is_approved': True
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_parent_and_specialist_can_revoke_assignment(self):
        """Assigned specialist or parent can revoke an active link assignment."""
        self.authenticate_user(self.specialist)
        response = self.client.delete(f'/api/v1/specialist/assignments/{self.approved_assignment.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(SpecialistChildAssignment.objects.filter(pk=self.approved_assignment.id).exists())


class CommunityForumModuleTests(TestCase):
    """
    Week 14: Community Forum & Peer Support Center Automated Test Suite
    Tests thread creation, multi-user comments, search & categories,
    author authorization, and administrative moderation.
    """

    def setUp(self):
        self.client = APIClient()

        # 1. Create Parent author
        self.parent = User.objects.create_user(
            username='parent_noura',
            email='noura.parent@example.com',
            password='ParentPassword123!',
            first_name='نورة',
            last_name='العتيبي',
            role=User.Role.PARENT
        )

        # 2. Create Specialist responder
        self.specialist = User.objects.create_user(
            username='dr_mona',
            email='dr.mona@example.com',
            password='SpecialistPassword123!',
            first_name='د. منى',
            last_name='السالم',
            role=User.Role.SPECIALIST
        )

        # 3. Create Admin user
        self.admin = User.objects.create_user(
            username='admin_supervisor',
            email='supervisor@example.com',
            password='AdminPassword123!',
            first_name='System',
            last_name='Moderator',
            role=User.Role.ADMINISTRATOR
        )

        # 4. Create another parent for unauthorized tests
        self.other_parent = User.objects.create_user(
            username='parent_tariq',
            email='tariq.parent@example.com',
            password='ParentPassword123!',
            first_name='طارق',
            last_name='الغامدي',
            role=User.Role.PARENT
        )

        # 5. Seed initial posts and comments
        self.post1 = CommunityPost.objects.create(
            author=self.parent,
            category='Sensory Regulation / تنظيم الحواس',
            title='استراتيجيات التعامل مع الحساسية الصوتية عند الأطفال',
            content='نشارككم تجربتنا مع استخدام المؤقتات وسماعات عزل الضوضاء عند استخدام الأجهزة.',
            moderation_status=CommunityPost.ModerationStatus.APPROVED
        )

        self.comment1 = CommunityComment.objects.create(
            post=self.post1,
            author=self.specialist,
            content='نهج ممتاز جداً، التحكم المسبق يقلل التوتر لدى الطفل.'
        )

        self.post2 = CommunityPost.objects.create(
            author=self.specialist,
            category='Daily Routines / الروتين اليومي',
            title='أهمية الجداول البصرية في تعزيز استقلالية الطفل',
            content='الجداول البصرية تساعد في تقليل التوتر الناتج عن الانتقال بين الأنشطة اليومية.',
            moderation_status=CommunityPost.ModerationStatus.APPROVED
        )

    def authenticate_user(self, user):
        token = JWTService.generate_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_list_community_posts_success(self):
        """Authenticated users can list approved community posts."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/community/posts/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertGreaterEqual(len(response.data['data']), 2)

        # Check post properties
        first = response.data['data'][0]
        self.assertIn('title', first)
        self.assertIn('category', first)
        self.assertIn('author_role', first)
        self.assertIn('comments_count', first)

    def test_filter_posts_by_category(self):
        """Users can filter posts by specific category."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/community/posts/', {'category': 'Daily Routines / الروتين اليومي'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        for item in response.data['data']:
            self.assertEqual(item['category'], 'Daily Routines / الروتين اليومي')

    def test_search_posts_by_keyword(self):
        """Users can search posts by title/content keyword."""
        self.authenticate_user(self.parent)
        response = self.client.get('/api/v1/community/posts/', {'search': 'الجداول البصرية'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(len(response.data['data']), 1)
        self.assertEqual(response.data['data'][0]['id'], self.post2.id)

    def test_parent_create_post_success(self):
        """Parents can create and publish new discussion threads."""
        self.authenticate_user(self.parent)
        payload = {
            'category': 'Communication & Speech / التواصل والتخاطب',
            'title': 'تطبيق أسلوب بيكس (PECS) في المنزل',
            'content': 'هل جربتم استخدام بطاقات بيكس للتواصل، وما هي أفضل طريقة لترتيب البطاقات؟'
        }
        response = self.client.post('/api/v1/community/posts/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['title'], payload['title'])
        self.assertEqual(response.data['data']['author_role'], 'PARENT')

    def test_create_post_validation_error(self):
        """Empty title or short content is rejected with 400 Bad Request."""
        self.authenticate_user(self.parent)
        response = self.client.post('/api/v1/community/posts/', {
            'category': 'Daily Routines / الروتين اليومي',
            'title': 'Hi',
            'content': 'No'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])

    def test_retrieve_post_detail_with_comments(self):
        """Post details endpoint returns the full post and its comments."""
        self.authenticate_user(self.parent)
        response = self.client.get(f'/api/v1/community/posts/{self.post1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['id'], self.post1.id)
        self.assertIn('comments', response.data['data'])
        self.assertEqual(len(response.data['data']['comments']), 1)
        self.assertEqual(response.data['data']['comments'][0]['author_role'], 'SPECIALIST')

    def test_add_comment_to_post(self):
        """Specialists and parents can reply to discussions."""
        self.authenticate_user(self.specialist)
        payload = {'content': 'ننصح ببدء جدول بطاقات من مرحلة صورة واحدة قبل الانتقال للجمل.'}
        response = self.client.post(
            f'/api/v1/community/posts/{self.post1.id}/comments/',
            payload,
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(response.data['data']['author_role'], 'SPECIALIST')
        self.assertEqual(self.post1.comments.count(), 2)

    def test_author_can_edit_own_post(self):
        """Post author can edit their own discussion title and content."""
        self.authenticate_user(self.parent)
        response = self.client.put(
            f'/api/v1/community/posts/{self.post1.id}/',
            {
                'category': self.post1.category,
                'title': 'عنوان محدث وتجربة موسعة',
                'content': 'محتوى محدث ومفصل بعد الملاحظات والتوصيات.'
            },
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.post1.refresh_from_db()
        self.assertEqual(self.post1.title, 'عنوان محدث وتجربة موسعة')

    def test_unauthorized_user_cannot_edit_other_post(self):
        """A user cannot edit another user's post (403 Forbidden)."""
        self.authenticate_user(self.other_parent)
        response = self.client.put(
            f'/api/v1/community/posts/{self.post1.id}/',
            {
                'category': self.post1.category,
                'title': 'محاولة تعديل غير مصرحة',
                'content': 'محتوى غير مصرح.'
            },
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_author_can_delete_own_post(self):
        """Post author can delete their own thread."""
        self.authenticate_user(self.parent)
        response = self.client.delete(f'/api/v1/community/posts/{self.post1.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(CommunityPost.objects.filter(pk=self.post1.id).exists())

    def test_unauthorized_user_cannot_delete_other_post(self):
        """A user cannot delete another user's thread (403 Forbidden)."""
        self.authenticate_user(self.other_parent)
        response = self.client.delete(f'/api/v1/community/posts/{self.post1.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(CommunityPost.objects.filter(pk=self.post1.id).exists())

    def test_admin_can_moderate_post(self):
        """Administrators can flag or reject community posts."""
        self.authenticate_user(self.admin)
        response = self.client.patch(
            f'/api/v1/community/posts/{self.post1.id}/moderate/',
            {'moderation_status': 'FLAGGED'},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.post1.refresh_from_db()
        self.assertEqual(self.post1.moderation_status, CommunityPost.ModerationStatus.FLAGGED)

    def test_get_community_categories(self):
        """All users can retrieve list of forum categories with post counts."""
        response = self.client.get('/api/v1/community/categories/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertIsInstance(response.data['data'], list)
        self.assertGreaterEqual(len(response.data['data']), 6)









