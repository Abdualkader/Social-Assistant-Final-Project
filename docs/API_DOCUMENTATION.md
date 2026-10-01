# Social Assistant Platform — REST API Documentation (v1)

> **Specification Level:** API Foundation & Authentication (Weeks 3 & 4)  
> **Base URL:** `http://127.0.0.1:8000/api/v1/`  
> **Protocol:** JSON over HTTP/HTTPS  
> **Authentication Scheme:** HTTP Bearer JSON Web Token (`Authorization: Bearer <token>`)  
> **Authorization Model:** Role-Based Access Control (RBAC: `PARENT`, `SPECIALIST`, `ADMINISTRATOR`)

---

## 1. Response Standard

All endpoints under `/api/v1/` adhere strictly to consistent JSON response envelopes:

### Success Envelope (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional human-readable confirmation message",
  "meta": {
    "count": 5
  }
}
```

### Error Envelope (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Server Error`)
```json
{
  "success": false,
  "error": {
    "message": "Human-readable summary of the error",
    "code": "ERROR_CODE_IDENTIFIER",
    "details": {
      "field_name": ["Specific validation error message"]
    }
  }
}
```

### Standard Error Codes
* `VALIDATION_ERROR` (`400`): Request payload failed field-level or model validation rules.
* `UNAUTHORIZED` / `INVALID_CREDENTIALS` / `TOKEN_EXPIRED` (`401`): Missing, invalid, expired, or rejected authentication credentials.
* `FORBIDDEN` (`403`): Access denied by Role-Based Access Control (RBAC) permissions or child profile isolation.
* `NOT_FOUND` (`404`): The requested resource does not exist.
* `METHOD_NOT_ALLOWED` (`405`): The HTTP method is not permitted on this route.
* `INTEGRITY_ERROR` (`409`): Database constraint violation (e.g. duplicate email).
* `INTERNAL_SERVER_ERROR` (`500`): Unexpected server error (stack traces hidden from clients).

---

## 2. Authentication & Authorization (Week 4)

Protected endpoints require the client to supply a valid JWT access token in the standard HTTP Authorization header:

```http
Authorization: Bearer <your_jwt_access_token>
```

### Role-Based Access Control (RBAC) Taxonomy

| Role | System Identifier | Permissions & Boundaries |
|---|---|---|
| **Parent** | `PARENT` | Can register/login, manage own profile, view and create own child profiles, record behavior and activity logs for own children. Cannot access another parent's child data. |
| **Teacher / Specialist** | `SPECIALIST` | Can register/login, view authorized children linked via approved `SpecialistChildAssignment`, browse developmental activity library, and log observations for assigned children. Cannot create child profiles. |
| **Administrator** | `ADMINISTRATOR` | Platform supervisor with universal read/write access to all profiles, children, and system audits. Cannot be self-registered publicly. |

---

## 3. Authentication Endpoints

### 3.1 Register User Account
`POST /api/v1/auth/register/`

Creates a new user profile with secure cryptographic password hashing (PBKDF2/SHA256) and immediately returns an active JWT session.

* **Authorization:** None (Public)
* **Request Body:**
```json
{
  "name": "Fatima Al-Zahra",
  "email": "fatima@example.com",
  "password": "SecurePassword123!",
  "role": "PARENT",
  "phone_number": "+966501234567"
}
```
* **Field Validation:**
  * `name`: Required, min 2 characters.
  * `email`: Required, valid email format, unique in system.
  * `password`: Required, min 8 characters, letters and numbers required.
  * `role`: Required choice: `PARENT` or `SPECIALIST`. (Admin cannot be self-registered).
* **Response Sample (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Fatima Al-Zahra",
      "first_name": "Fatima",
      "last_name": "Al-Zahra",
      "email": "fatima@example.com",
      "role": "PARENT",
      "phone_number": "+966501234567",
      "profile_metadata": {},
      "created_at": "2026-10-01T20:00:00Z"
    }
  },
  "message": "User account registered successfully."
}
```

---

### 3.2 User Login
`POST /api/v1/auth/login/`

Authenticates credentials and generates a signed JWT token. Employs generic error responses to prevent user enumeration attacks.

* **Authorization:** None (Public)
* **Request Body:**
```json
{
  "email": "fatima@example.com",
  "password": "SecurePassword123!"
}
```
* **Response Sample (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Fatima Al-Zahra",
      "email": "fatima@example.com",
      "role": "PARENT"
    }
  },
  "message": "Login successful."
}
```
* **Invalid Credentials Response (`401 Unauthorized`):**
```json
{
  "success": false,
  "error": {
    "message": "Invalid email or password.",
    "code": "INVALID_CREDENTIALS",
    "details": null
  }
}
```

---

### 3.3 Get Current User Profile
`GET /api/v1/auth/me/` (or `GET /api/v1/profile/`)

Returns authenticated identity, role, and profile metadata.

* **Authorization:** Required (`Bearer <token>`)
* **Response Sample (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Fatima Al-Zahra",
    "email": "fatima@example.com",
    "role": "PARENT",
    "phone_number": "+966501234567",
    "profile_metadata": {},
    "created_at": "2026-10-01T20:00:00Z"
  },
  "message": "User profile retrieved successfully."
}
```

---

### 3.4 User Logout
`POST /api/v1/auth/logout/`

Confirms client-side token discard and session termination.

* **Authorization:** Required (`Bearer <token>`)
* **Response Sample (`200 OK`):**
```json
{
  "success": true,
  "data": null,
  "message": "Logged out successfully. Please clear client-side token storage."
}
```

---

---

## 4. Parent Profile & Child Domain Endpoints (Week 5)

### 4.1 Parent Profile (`/api/v1/profile/`)

* **`GET /api/v1/profile/`** (also accessible at `/api/v1/profile`)
  * **Authorization:** Required (`Bearer <token>`)
  * **Description:** Retrieves the authenticated parent/user's profile information including name, email, role, phone number, creation timestamp, and metadata.
  * **Response Sample (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "Sarah Al-Mansoor",
      "email": "sarah.parent@example.com",
      "role": "PARENT",
      "role_display": "Parent / Caregiver",
      "phone_number": "+966 50 123 4567",
      "created_at": "2026-10-01T12:00:00Z",
      "profile_metadata": {
        "preferred_language": "en",
        "bio": "Member of Riyadh ASD Family Circle"
      }
    }
  },
  "message": "User profile retrieved successfully"
}
```

* **`PUT /api/v1/profile/`** (also supports `PATCH`)
  * **Authorization:** Required (`Bearer <token>`)
  * **Description:** Updates editable profile fields for the authenticated user.
  * **Allowed Editable Fields:** `name`, `email`, `phone_number`, `profile_metadata`.
  * **Locked / Protected Fields:** `id`, `role`, `is_staff`, `is_superuser`, `password` cannot be modified through this endpoint.
  * **Validation:** Name must be at least 2 characters. Email must be valid and unique across active users.
  * **Request Body:**
```json
{
  "name": "Sarah Al-Mansoor",
  "email": "sarah.parent@example.com",
  "phone_number": "+966 50 987 6543",
  "profile_metadata": {
    "preferred_language": "ar",
    "bio": "Updated caregiver notes"
  }
}
```

---

### 4.2 Children Profiles (`/api/v1/children/`)

* **`GET /api/v1/children/`** (also accessible at `/api/v1/children`)
  * **Authorization:** Required (`Bearer <token>`)
  * **RBAC Filtering & Ownership Enforcement:**
    * Parents: Returns ONLY children belonging to `request.user`.
    * Specialists: Returns only children linked with approved `SpecialistChildAssignment`.
    * Administrators: Returns all children (supports `?parent_id=` query filter).
  * **Response:** Array of child profile objects with calculated `age`, `relationship_display`, and `diagnosis_display`.

* **`POST /api/v1/children/`**
  * **Authorization:** Parents and Administrators only (`Bearer <token>`)
  * **RBAC Rule:** Automatically binds `parent = request.user` for Parents. Client-supplied `parent` ID is safely ignored/prevented. Specialists receive `403 Forbidden`.
  * **Validation:**
    * `name`: Required, min 2 characters, max 150 characters.
    * `date_of_birth`: Required, valid date, cannot be in the future.
    * `relationship`: Required choice (`MOTHER`, `FATHER`, `GUARDIAN`, `OTHER`).
    * `diagnosis_info`: Required choice (`LEVEL_1`, `LEVEL_2`, `LEVEL_3`, `EVALUATION`, `OTHER`).
    * `developmental_level`: Required, min 3 characters, max 255 characters.
    * `sensory_notes`: Optional text up to 2000 characters.
  * **Request Body:**
```json
{
  "name": "Rayan",
  "date_of_birth": "2019-04-12",
  "relationship": "MOTHER",
  "diagnosis_info": "LEVEL_2",
  "developmental_level": "Emerging verbal speech, working on eye contact",
  "sensory_notes": "Sensitive to sudden sirens; calmed by weighted lap pad"
}
```

* **`GET /api/v1/children/<pk>/`**
  * **Authorization:** Required (`Bearer <token>`)
  * **Ownership Rule:** Backend verifies ownership. Returns `200 OK` if child belongs to `request.user`. Returns `403 Forbidden` if another parent attempts unauthorized access (`Parent A` cannot access `Parent B`'s child). Returns `404 Not Found` if child does not exist.

* **`PUT /api/v1/children/<pk>/`** (also supports `PATCH`)
  * **Authorization:** Required (`Bearer <token>`)
  * **Ownership Rule:** Verifies ownership. Returns `403 Forbidden` if user is not the owning parent or administrator. Updates allowed fields with validation.

* **`DELETE /api/v1/children/<pk>/`**
  * **Authorization:** Required (`Bearer <token>`)
  * **Ownership Rule:** Verifies ownership. Returns `403 Forbidden` if user is not the owning parent or administrator. Deletes the child record and returns `204 No Content` or `200 OK`.

---

### 4.2 Behavior Observations (`/api/v1/behavior-logs/`)

* **`GET /api/v1/behavior-logs/`**
  * **Authorization:** Required (`Bearer <token>`)
  * **Query Parameters:** `?child_id=`, `?min_intensity=`, `?behavior_type=`
  * **RBAC Rule:** Automatically restricts returned logs to children authorized for `request.user`.

* **`POST /api/v1/behavior-logs/`**
  * **Authorization:** Required (`Bearer <token>`)
  * **RBAC Rule:** Verifies `request.user` has authorization for `child`. Returns `403 Forbidden` on unauthorized child ID. Binds `logged_by = request.user`.
  * **Request Body:**
```json
{
  "child": 1,
  "behavior_type": "SENSORY_OVERLOAD",
  "observation": "Covering ears during school bell",
  "event_description": "Loud bell rang while moving between classrooms.",
  "trigger_description": "Acoustic high-frequency alarm",
  "intensity": 3,
  "intervention_used": "Offered noise-canceling headphones",
  "timestamp": "2026-10-01T15:30:00Z"
}
```

---

### 4.3 Activity Catalog & Logs (`/api/v1/activities/` & `/api/v1/activity-logs/`)

* **`GET /api/v1/activities/`**: Requires authentication (`Bearer <token>`). Returns library of developmental exercises.
* **`GET /api/v1/activities/<pk>/`**: Requires authentication. Returns specific activity instructions.
* **`GET /api/v1/activity-logs/`**: Requires authentication. Scoped by RBAC to authorized children.
* **`POST /api/v1/activity-logs/`**: Requires authentication. Validates child authorization and binds `assigned_by = request.user`.
