# Social Assistant Platform — REST API Documentation (v1)

> **Specification Level:** API Foundation (Week 3)  
> **Base URL:** `http://127.0.0.1:8000/api/v1/`  
> **Protocol:** JSON over HTTP/HTTPS  
> **Authentication Notice:** Full User & Role Authentication (JWT/RBAC) will be enforced in **Week 4**. In Week 3, foundation endpoints are open in development mode to verify architecture and serializers.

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

### Error Envelope (`400 Bad Request`, `404 Not Found`, `409 Conflict`, `500 Server Error`)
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
* `NOT_FOUND` (`404`): The requested resource does not exist.
* `METHOD_NOT_ALLOWED` (`405`): The HTTP method is not permitted on this route.
* `INTEGRITY_ERROR` (`409`): Database constraint violation (e.g. duplicate key or invalid foreign key).
* `UNAUTHORIZED` (`401`): Authentication required (Enforced in Week 4).
* `FORBIDDEN` (`403`): Access denied by role-based authorization (Enforced in Week 4).
* `INTERNAL_SERVER_ERROR` (`500`): Unexpected server error (stack traces hidden from clients).

---

## 2. API v1 Catalog & Discovery

### `GET /api/v1/`
Returns the root index of all registered endpoints and current service operational statuses.

* **Method:** `GET`
* **Response Sample:**
```json
{
  "success": true,
  "data": {
    "version": "v1",
    "name": "Social Assistant Platform REST API",
    "status": "operational",
    "documentation": "/api/v1/docs/",
    "endpoints": {
      "health": "/api/v1/health/",
      "children": "/api/v1/children/",
      "activities": "/api/v1/activities/",
      "activity_logs": "/api/v1/activity-logs/",
      "behavior_logs": "/api/v1/behavior-logs/",
      "auth_foundation": "/api/v1/auth/",
      "users_foundation": "/api/v1/users/",
      "ai_foundation": "/api/v1/ai/",
      "reports_foundation": "/api/v1/reports/",
      "community_foundation": "/api/v1/community/"
    }
  }
}
```

### `GET /api/v1/health/`
Versioned health check using standardized envelope.

* **Response Sample:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "version": "1.0.0",
    "api_version": "v1",
    "environment": "development"
  },
  "message": "Social Assistant API v1 operational."
}
```

### `GET /api/v1/schema/`
Returns the automated OpenAPI / Swagger-compatible schema definition.

---

## 3. Child Management Endpoints

### `GET /api/v1/children/`
Retrieves a list of child profiles.

* **Method:** `GET`
* **Query Parameters:**
  * `parent_id` *(optional, integer)*: Filter children by parent user ID.
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "parent": 2,
      "parent_name": "Sarah Al-Mansoor",
      "parent_email": "sarah.parent@example.com",
      "name": "Rayan",
      "date_of_birth": "2019-04-12",
      "diagnosis_info": "LEVEL_2",
      "diagnosis_display": "Level 2 - Requiring Substantial Support",
      "developmental_level": "Emerging verbal speech (2-3 word sentences), sensory processing sensitivity",
      "sensory_notes": "Sensitive to sudden loud sounds (blenders, vacuum). Enjoys deep lap pressure.",
      "created_at": "2026-10-01T16:48:26.541230Z",
      "updated_at": "2026-10-01T16:48:26.541249Z"
    }
  ],
  "meta": {
    "count": 1
  }
}
```

### `POST /api/v1/children/`
Creates a new child profile with server-side validation.

* **Method:** `POST`
* **Headers:** `Content-Type: application/json`
* **Request Body:**
```json
{
  "parent": 2,
  "name": "Yasmin",
  "date_of_birth": "2020-03-10",
  "diagnosis_info": "LEVEL_1",
  "developmental_level": "Fluent vocabulary, social turn-taking difficulty",
  "sensory_notes": "Calmed by visual sand timers and soft melodies."
}
```
* **Validation Rules:**
  * `name`: Required, trimmed, minimum 2 characters.
  * `date_of_birth`: Required, format `YYYY-MM-DD`, cannot be in the future, maximum age 30 years.
  * `diagnosis_info`: Must be one of `LEVEL_1`, `LEVEL_2`, `LEVEL_3`, `EVALUATION`, `OTHER`.
  * `developmental_level`: Required, minimum 3 characters.

### `GET /api/v1/children/{id}/`
Retrieves a single child record. Returns `404 Not Found` if the child ID does not exist.

---

## 4. Activities Catalog Endpoints

### `GET /api/v1/activities/`
Browse catalog of developmental, sensory, and behavioral exercises.

* **Method:** `GET`
* **Query Parameters:**
  * `category` *(optional, string)*: Filter by category (`COMMUNICATION`, `SOCIAL`, `MOTOR`, `SENSORY`, `COGNITIVE`, `DAILY_LIVING`).
  * `difficulty` *(optional, string)*: Filter by difficulty (`EASY`, `MEDIUM`, `HARD`).
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "Sensory Calming Corner with Deep Pressure",
      "category": "SENSORY",
      "category_display": "Sensory Regulation",
      "difficulty": "EASY",
      "difficulty_display": "Easy / Beginner",
      "description": "Guide child to a designated quiet corner with dim lighting, weighted lap pad, and visual timer.",
      "learning_objectives": "Emotional self-regulation, body awareness, reducing sensory overload triggers.",
      "created_at": "2026-10-01T16:48:26.578120Z",
      "updated_at": "2026-10-01T16:48:26.578140Z"
    }
  ],
  "meta": {
    "count": 1,
    "filters": {
      "category": "SENSORY",
      "difficulty": null
    }
  }
}
```

### `GET /api/v1/activities/{id}/`
Retrieves detailed instructions and learning goals for an activity.

---

## 5. Activity Logs (Assignment & Completion)

### `GET /api/v1/activity-logs/`
Lists assigned and completed activity logs.

* **Method:** `GET`
* **Query Parameters:**
  * `child_id` *(optional, integer)*: Filter by child ID.
  * `activity_id` *(optional, integer)*: Filter by activity ID.
  * `status` *(optional, string)*: Filter by `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `SKIPPED`.

### `POST /api/v1/activity-logs/`
Assigns an activity to a child or records its completion.

* **Request Body:**
```json
{
  "child": 1,
  "activity": 2,
  "assignment_status": "COMPLETED",
  "completion_status": true,
  "score": 90,
  "notes": "Child was enthusiastic and matched all four pairs independently."
}
```
* **Validation Rules:**
  * `score`: Optional integer between 0 and 100.

---

## 6. Behavior Observation Logs

### `GET /api/v1/behavior-logs/`
Retrieves logged behavioral incidents and observation records.

* **Method:** `GET`
* **Query Parameters:**
  * `child_id` *(optional, integer)*: Filter by child.
  * `min_intensity` *(optional, integer 1-5)*: Minimum intensity threshold.
  * `behavior_type` *(optional, string)*: Filter by category (`MELTDOWN`, `TANTRUM`, `SENSORY_OVERLOAD`, `STIMMING`, `ELOPEMENT`, `AGGRESSION`, `POSITIVE_ENGAGEMENT`, `OTHER`).

### `POST /api/v1/behavior-logs/`
Records a behavioral incident or observation.

* **Method:** `POST`
* **Request Body:**
```json
{
  "child": 1,
  "behavior_type": "SENSORY_OVERLOAD",
  "observation": "Covering ears during vacuuming",
  "event_description": "Vocal distress when vacuum was turned on in adjacent hallway.",
  "trigger_description": "Loud sudden appliance sound without visual countdown.",
  "intensity": 3,
  "intervention_used": "Offered noise-canceling headphones and guided to quiet corner.",
  "timestamp": "2026-10-01T16:00:00Z"
}
```
* **Validation Rules:**
  * `intensity`: Required integer between **1 (Mild)** and **5 (Severe)**.
  * `timestamp`: Cannot be in the future.
  * `observation`: Required, at least 3 characters.

---

## 7. Roadmap Foundations

The following routes are registered in the router as foundational endpoints and will be expanded in their respective milestone weeks:

| Endpoint | Target Milestone | Scope |
|---|---|---|
| `/api/v1/auth/` | **Week 4** | User Registration, Login, JWT tokens, RBAC permissions |
| `/api/v1/users/` | **Week 4** | User profile endpoints, specialist verification |
| `/api/v1/ai/` | **Week 9** | Generative AI integration, context prompt builder, safety filters |
| `/api/v1/reports/` | **Week 12** | Progress calculation, report generation, summary analytics |
| `/api/v1/community/` | **Week 14** | Forum posts, comment threads, content moderation |
