"""
Automated Test Suite for API v1 Architecture, Authentication, and RBAC
Week 4: Comprehensive test coverage for Registration, Login, JWT tokens, Protected Routes, and Role-Based Access Control.
"""

from datetime import date, datetime, timedelta, timezone
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
import jwt
from django.conf import settings

from core.models import User, Child, Activity, BehaviorLog, ActivityLog, SpecialistChildAssignment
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
        now = datetime.now(timezone.utc)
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
            'timestamp': datetime.now(timezone.utc).isoformat()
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

