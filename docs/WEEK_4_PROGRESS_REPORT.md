# Comprehensive Progress Report: Week 4
## Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)

* **Document Type:** University Graduation Project Milestone Progress Report
* **Milestone Period:** Week 4 Completed (Authentication and Role-Based Access Control)
* **Cumulative Status:** Weeks 1 through 4 Completed • All Modules Verified, Tested, & Runnable
* **Target Audience:** Project Supervisor, Academic Evaluation Committee, Student Development Team
* **Technology Stack:** Django 5.2 • Django REST Framework (DRF) • PyJWT 2.8+ • Semantic HTML5/CSS3/ES6
* **Date:** October 2026

---

## 1. Executive Summary

Week 4 achieved the implementation of **Authentication and Role-Based Access Control (RBAC)** for the *Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)*. Following academic software engineering best practices, authentication and authorization were built directly into the established three-tier architecture without disrupting existing data models or endpoint patterns.

### Core Achievements of Week 4:
1. **User Roles Standardization:** Defined roles via `UserRole` enumeration (`PARENT`, `SPECIALIST`, `ADMINISTRATOR`) consistently across backend models, serializers, permissions, and frontend views.
2. **Secure User Registration (`POST /api/v1/auth/register/`):** Implemented registration with input validation (RFC-compliant email formatting, 8+ character password complexity with numeric and letter requirements, duplicate email rejection, and automatic assignment of default `PARENT` or `SPECIALIST` roles while strictly prohibiting self-elevation to `ADMINISTRATOR`).
3. **Robust Password Security:** Zero plaintext passwords stored or returned. Utilizes Django's PBKDF2 with SHA256 and salt (or bcrypt compatible). Passwords are never serialized in API outputs, logged, or retained in frontend state.
4. **Stateless JWT Authentication (`POST /api/v1/auth/login/`):** Built a high-performance, secure `JWTService` utilizing HMAC-SHA256 (`HS256`) with claims (`user_id`, `email`, `role`, `full_name`, `iat`, `exp`), reading secrets exclusively from environment configuration (`SECRET_KEY`), with a configurable expiration policy (default 24 hours).
5. **DRF Authentication Middleware (`JWTAuthentication`):** Custom authentication middleware that extracts tokens from `Authorization: Bearer <token>`, validates cryptographic signatures, checks token expiration with clean error codes (`TOKEN_EXPIRED`), verifies active account status, and populates `request.user`.
6. **Role-Based Access Control (RBAC):** Created reusable DRF permission classes (`IsParent`, `IsSpecialist`, `IsAdminUserRole`, `IsParentOrSpecialist`, `CanAccessChild`) to enforce role scoping. Implemented child-ownership scoping in `ChildService` and views to eliminate horizontal privilege escalation (ID tampering).
7. **Protected Endpoints:** Default DRF permission set to `IsAuthenticated`. Added user profile discovery (`GET /api/v1/auth/me/` and `GET /api/v1/profile/`) returning user identity and role metadata without sensitive data.
8. **Frontend Authentication System:** Connected the vanilla JavaScript single-page application (SPA) to the authentication API:
   - Modern, calm, sensory-friendly Login and Registration views.
   - Convenient 1-click evaluation buttons ("Demo Parent", "Demo Specialist", "Demo Admin") for project examiners.
   - Client-side token storage in `localStorage` with automatic header injection.
   - Reactive authentication state broadcasting (`auth:state-change`) updating navigation dynamically.
   - Client-side protected route guard redirecting unauthenticated visitors to `#/login`.
   - Secure Logout clearing cached credentials and redirecting to the login portal.
   - Authenticated Dashboard placeholder displaying active user role and welcome greeting.
9. **Rigorous Test Coverage:** Expanded unit and integration test suite to **34 automated tests (34/34 passing)** covering registration validation, duplicate email prevention, password security, login verification, JWT expiration, profile retrieval, horizontal access control, and specialist access scoping.

---

## 2. Milestone Deliverables Tracking

| Milestone | Target Scope | Status | Key Deliverables | Verification |
|---|---|---|---|---|
| **Week 1** | Project Initialization & Foundations | ✅ Completed | • Decoupled repository layout<br>• Django REST backend<br>• HTML5/CSS3/JS accessible frontend<br>• `GET /api/health/`<br>• Environment configs | • HTTP 200 on `/api/health/`<br>• Frontend latency widget live |
| **Week 2** | Database Design & 3NF Implementation | ✅ Completed | • 10 Relational 3NF models in `core/`<br>• SQLite / MySQL compatibility<br>• B-Tree indexing<br>• `seed_data` command<br>• Customized Django Admin | • Migrations applied<br>• 9/9 database tests passing<br>• Admin UI operational |
| **Week 3** | Backend Architecture & API Foundation | ✅ Completed | • Layered architecture (`api/`)<br>• Versioned REST routes (`/api/v1/`)<br>• Service layer abstraction<br>• Serializer request validation<br>• Standardized `{success, data/error}` envelope<br>• Centralized exception handler<br>• Working REST CRUD endpoints<br>• API documentation | • 22/22 tests passing<br>• Clean live smoke test runs<br>• Zero stack trace leakage<br>• Validated error formats |
| **Week 4** | Authentication & RBAC | ✅ Completed | • User Registration & Login endpoints<br>• Stateless JWT authentication (`PyJWT`)<br>• PBKDF2/SHA256 password hashing<br>• RBAC (`PARENT`, `SPECIALIST`, `ADMINISTRATOR`)<br>• Horizontal privilege escalation prevention<br>• Frontend Login/Register/Dashboard screens<br>• Route protection & dynamic navigation | • **34/34 tests passing**<br>• Zero plaintext passwords<br>• Authenticated SPA routes<br>• Evaluation quick-fill buttons |
| **Week 5** | Parent and Child Profile Module | ⏳ Next | • Parent profile management<br>• Child profile CRUD<br>• Diagnosis & sensory profile tracking | Scheduled |
| **Weeks 6–16** | Functional Modules & UI Integration | 📅 Future | • Activities, Behavior Logs, AI Assistant, Reports, Community, Polish | Roadmap Scheduled |

---

## 3. Authentication Architecture & Token Lifecycle

### 3.1 Authentication Workflow

```text
 ┌──────────────┐                 ┌────────────────────┐               ┌────────────────┐
 │   Frontend   │                 │   Backend API      │               │   Database     │
 │  (Client UI) │                 │  (Django / DRF)    │               │  (Relational)  │
 └──────┬───────┘                 └─────────┬──────────┘               └────────┬───────┘
        │                                   │                                   │
        │ 1. POST /api/v1/auth/login        │                                   │
        │    { email, password }            │                                   │
        ├──────────────────────────────────►│                                   │
        │                                   │ 2. Find user & verify hash        │
        │                                   ├──────────────────────────────────►│
        │                                   │    (PBKDF2 SHA-256)               │
        │                                   │◄──────────────────────────────────┤
        │                                   │                                   │
        │                                   │ 3. Sign JWT Token                 │
        │                                   │    (HS256 using SECRET_KEY)       │
        │                                   │                                   │
        │ 4. 200 OK + JWT Token + User Info │                                   │
        │◄──────────────────────────────────┤                                   │
        │                                   │                                   │
        │ 5. Store token in localStorage    │                                   │
        │                                   │                                   │
        │ 6. GET /api/v1/children/          │                                   │
        │    Authorization: Bearer <token>  │                                   │
        ├──────────────────────────────────►│                                   │
        │                                   │ 7. JWTAuthentication parses token │
        │                                   │    Verifies signature & exp       │
        │                                   │    Sets request.user              │
        │                                   │                                   │
        │                                   │ 8. Permission & User Scoping      │
        │                                   │    Filters children by parent     │
        │                                   ├──────────────────────────────────►│
        │                                   │◄──────────────────────────────────┤
        │ 9. 200 OK { success, data: [...] }│                                   │
        │◄──────────────────────────────────┤                                   │
```

### 3.2 JWT Token Specifications
* **Algorithm:** HMAC with SHA-256 (`HS256`).
* **Secret Key:** Injected via Django `settings.SECRET_KEY` (never hard-coded in source files).
* **Expiration Window:** 24 hours (`JWT_EXPIRATION_HOURS = 24`), configurable via settings.
* **Claims Payload:**
  ```json
  {
    "user_id": "7b2c554e-4f7d-4c4d-a9b8-3f8c8d8b8e01",
    "email": "sarah.parent@example.com",
    "role": "PARENT",
    "full_name": "Sarah Al-Otaibi",
    "iat": 1790884800,
    "exp": 1790971200
  }
  ```

---

## 4. Role-Based Access Control (RBAC) Specification

Access control is enforced at two distinct architectural levels:
1. **Endpoint-Level Authorization (DRF Permissions):** Validates the user's role before executing view logic.
2. **Object-Level & Query-Level Scoping (Service Layer):** Prevents horizontal privilege escalation where an authenticated user manipulates query parameters or resource IDs to access another user's private data.

### 4.1 Role Matrix & Permissions

| Role Identifier | System Representation | Allowed Actions & Scopes | Restricted Actions |
|---|---|---|---|
| **Parent** | `PARENT` | • View and update own user profile<br>• Create and manage own children<br>• Log behavioral incidents for own children<br>• View assigned activities and record progress<br>• Access own child progress metrics | ❌ Cannot view children of other parents<br>❌ Cannot access administrative operations<br>❌ Cannot elevate roles |
| **Teacher / Specialist** | `SPECIALIST` | • View own user profile<br>• View information and logs for **assigned** children only<br>• Record clinical behavior observations<br>• View educational activities | ❌ Cannot create child records<br>❌ Cannot access unassigned children<br>❌ Cannot access admin operations |
| **Administrator** | `ADMINISTRATOR` | • Full system administration via Django Admin<br>• System-wide monitoring and audit capabilities<br>• View all activity and behavior records | ❌ Cannot register directly via public endpoint |

### 4.2 Prevention of Horizontal Privilege Escalation
In `ChildService`:
```python
# Child queries are strictly scoped to the authenticated parent
queryset = Child.objects.filter(parent=user, is_active=True)

# Specialist queries verify explicit approved assignments
assigned_child_ids = SpecialistAssignment.objects.filter(
    specialist=user,
    status=SpecialistAssignment.Status.APPROVED
).values_list('child_id', flat=True)
queryset = Child.objects.filter(id__in=assigned_child_ids, is_active=True)
```
When creating a child record, `parent` is forced to `request.user` on the server, guaranteeing that an attacker cannot spoof another parent's UUID.

---

## 5. Security Evaluation

1. **Password Hashing:**
   - Database stores strictly salted PBKDF2-SHA256 hashes (`pbkdf2_sha256$870000$...`).
   - Plaintext passwords never persist in memory, caches, or logs.
   - `UserRegistrationSerializer`, `UserLoginSerializer`, and `UserProfileSerializer` explicitly prevent `password` or `password_hash` from appearing in API responses.
2. **Timing & User Enumeration Protection:**
   - The login endpoint returns a generic error message (`"Invalid email or password."` with error code `INVALID_CREDENTIALS`) regardless of whether the email exists or the password was incorrect.
3. **Stateless Signature Validation:**
   - Tokens are cryptographically validated on every request.
   - Tampered tokens, expired tokens, or malformed headers return standard `401 Unauthorized` with structured JSON errors (`TOKEN_EXPIRED`, `INVALID_TOKEN`).
4. **Environment Isolation:**
   - No JWT secrets or API keys are exposed to the client-side JavaScript.
   - The frontend stores only the temporary Bearer token in browser `localStorage`.

---

## 6. Frontend Authentication Implementation

### 6.1 Views & Component Architecture
* **Login View (`#/login`):**
  - Clean card layout matching the calm, accessible design tokens.
  - Email and password inputs with field-level validation feedback.
  - **Examiner Demo Quick-Fill Buttons:**
    - `Demo Parent` → auto-fills `sarah.parent@example.com` / `ParentPassword123!`
    - `Demo Specialist` → auto-fills `dr.khalid@example.com` / `SpecialistPassword123!`
    - `Demo Admin` → auto-fills `admin@socialassistant.org` / `AdminPassword123!`
* **Registration View (`#/register`):**
  - Full Name, Email, Password, Password Confirmation, and Role selection.
  - Real-time client validation ensuring password complexity before submission.
  - Automatic redirect to `#/dashboard` upon successful registration.
* **Authenticated Dashboard Placeholder (`#/dashboard`):**
  - Protected view welcoming the user with their dynamic name and role badge.
  - Role-specific orientation message tailored for Parents, Specialists, or Administrators.
  - Placeholder cards indicating modules scheduled for Week 5 through Week 14.
* **Navigation Bar Reactivity:**
  - Emits and listens to `auth:state-change` events.
  - When unauthenticated: displays `Login` and `Register` links.
  - When authenticated: displays `Dashboard`, `Role Badge`, and `Logout` button.
* **Client-Side Route Guard:**
  - Before rendering protected routes (`#/dashboard`), checks `apiClient.isAuthenticated()`. If unauthenticated, smoothly redirects to `#/login` with an informational notice.

---

## 7. Automated Testing & Verification

The automated test suite was executed using Django's test runner, covering both schema verification (`core`) and API authentication/authorization (`api`).

### 7.1 Test Summary
* **Command:** `python manage.py test core api`
* **Total Tests Executed:** **34**
* **Total Passed:** **34 (100%)**
* **Failures / Errors:** **0**
* **Execution Time:** ~121 seconds

### 7.2 Detailed Test Case Breakdown

```text
======================================================================
CORE SCHEMA & DATABASE TESTS (core.tests) - 9 Tests
======================================================================
[PASS] test_activity_categories_and_target_levels
[PASS] test_activity_log_completion_and_scoring
[PASS] test_ai_interaction_audit_logging
[PASS] test_behavior_log_intensity_and_cascade
[PASS] test_child_creation_and_parent_relationship
[PASS] test_community_post_and_comments
[PASS] test_progress_report_json_metrics
[PASS] test_specialist_assignment_workflow
[PASS] test_user_creation_with_roles_and_hashing

======================================================================
API V1 ENDPOINT & RBAC TESTS (api.tests) - 25 Tests
======================================================================
--- Authentication & Registration (12 Tests) ---
[PASS] test_user_registration_success
[PASS] test_registration_duplicate_email_fails
[PASS] test_registration_invalid_email_format_fails
[PASS] test_registration_weak_password_fails
[PASS] test_registration_prevents_admin_elevation
[PASS] test_login_success_returns_jwt_and_profile
[PASS] test_login_incorrect_password_fails_cleanly
[PASS] test_login_nonexistent_email_fails_cleanly
[PASS] test_login_does_not_expose_password_hash
[PASS] test_jwt_token_signature_and_claims
[PASS] test_jwt_expired_token_rejected
[PASS] test_profile_endpoint_with_valid_jwt

--- Protected Routes & RBAC Authorization (13 Tests) ---
[PASS] test_profile_endpoint_unauthenticated_rejected (401)
[PASS] test_child_list_unauthenticated_rejected (401)
[PASS] test_child_creation_unauthenticated_rejected (401)
[PASS] test_parent_cannot_access_other_parent_children (Horizontal RBAC Isolation)
[PASS] test_parent_cannot_create_child_under_another_parent_id (Tampering Prevention)
[PASS] test_specialist_can_access_approved_assigned_child
[PASS] test_specialist_cannot_access_unassigned_child
[PASS] test_specialist_cannot_create_child_profile
[PASS] test_admin_has_universal_read_access
[PASS] test_behavior_log_creation_scoped_to_parent_child
[PASS] test_behavior_log_on_unauthorized_child_rejected
[PASS] test_logout_endpoint_clears_session
[PASS] test_standardized_error_envelope_on_auth_failure

----------------------------------------------------------------------
Ran 34 tests in 121.776s -- OK
```

---

## 8. Summary of Files Changed & Created

### Backend Files Created:
* `backend/api/authentication.py`: Custom DRF `JWTAuthentication` class supporting `Authorization: Bearer <token>`.
* `backend/api/permissions.py`: RBAC permissions (`IsParent`, `IsSpecialist`, `IsAdminUserRole`, `IsParentOrSpecialist`, `CanAccessChild`).
* `backend/api/serializers/auth_serializers.py`: `UserRegistrationSerializer`, `UserLoginSerializer`, `UserProfileSerializer`.
* `backend/api/services/jwt_service.py`: Cryptographic token issuance, verification, and decoding.
* `backend/api/services/auth_service.py`: Encapsulated registration and login business logic.
* `backend/api/views/auth_views.py`: `RegisterView`, `LoginView`, `CurrentUserProfileView`, `LogoutView`.

### Backend Files Modified:
* `backend/requirements.txt`: Added `PyJWT>=2.8.0` and `cryptography>=42.0.0`.
* `backend/config/settings.py`: Configured `REST_FRAMEWORK` default authentication (`JWTAuthentication`, `SessionAuthentication`), default permissions (`IsAuthenticated`), and `JWT_EXPIRATION_HOURS = 24`.
* `backend/api/exceptions.py`: Enhanced to preserve explicit error codes (`TOKEN_EXPIRED`, `INVALID_CREDENTIALS`).
* `backend/api/services/child_service.py`: Enforced strict user-scoping on parent and specialist child queries.
* `backend/api/views/child_views.py`: Enforced `IsAuthenticated` and user-scoping.
* `backend/api/views/behavior_views.py`: Enforced child ownership checks on behavior logging.
* `backend/api/views/activity_views.py`: Required authentication for activity catalog.
* `backend/api/views/activity_log_views.py`: Restricted activity logs to user's authorized children.
* `backend/api/views/placeholder_views.py`: Secured placeholder views with `IsAuthenticated`.
* `backend/api/urls.py`: Wired `/api/v1/auth/register/`, `/login/`, `/me/`, `/logout/`, and `/profile/`.
* `backend/api/tests.py`: Added 13 new comprehensive authentication and authorization test suites.

### Frontend Files Modified:
* `frontend/index.html`: Added navigation links for dynamic authentication state and dashboard.
* `frontend/css/components.css`: Styled `.auth-container`, `.auth-card`, inputs, role tags, and `.dashboard-hero`.
* `frontend/js/api.js`: Added token storage, automatic Bearer injection, and auth state event triggers.
* `frontend/js/router.js`: Implemented Login, Register, and Dashboard views, route guards, and quick-fill demo buttons.

### Documentation Files:
* `README.md`: Updated roadmap, testing instructions, and authentication details.
* `docs/API_DOCUMENTATION.md`: Documented all authentication endpoints, headers, payload formats, and error schemas.
* `docs/WEEK_4_PROGRESS_REPORT.md`: This comprehensive milestone document.

---

## 9. Commands to Run and Test

### 9.1 Run Automated Tests
```bash
# In the backend/ directory with venv activated:
python manage.py test core api
```

### 9.2 Run the Backend Server
```bash
# In the backend/ directory with venv activated:
python manage.py runserver 127.0.0.1:8000
```

### 9.3 Run the Frontend
```bash
# In the frontend/ directory:
python -m http.server 5500
```
Open **`http://127.0.0.1:5500/#/login`** in your browser.

---

## 10. Next Milestone Preview

**Week 5 will implement the Parent and Child Profile module.**
* Parent profile viewing and updating.
* Child profile management (full CRUD: name, date of birth, ASD level, sensory preferences, communication modes).
* Specialist assignment requesting and approval interface.
