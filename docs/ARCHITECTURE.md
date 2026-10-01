# System Architecture & Development Foundation
## Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)

**Status:** Week 2 — Database Design and Implementation  
**Architecture Model:** Three-Tier Decoupled Architecture

---

## 1. Directory Layout

```text
Social Assistant Final Project/
│
├── backend/
│   ├── config/                     # Django project configuration
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py             # Environment-aware settings, CORS, DRF, 3NF DB config
│   │   ├── urls.py                 # Top-level URL routing & custom error handlers
│   │   └── wsgi.py
│   ├── core/                       # Core system, models, and health services
│   │   ├── __init__.py
│   │   ├── admin.py                # Django admin registration for all 9 entities
│   │   ├── apps.py
│   │   ├── management/             # Database management commands
│   │   │   └── commands/
│   │   │       └── seed_data.py    # Week 2 development seed dataset
│   │   ├── migrations/             # Database schema migrations
│   │   │   └── 0001_initial.py     # Initial 3NF migration with indexes
│   │   ├── models.py               # 3NF relational models (Users, Children, Activities, etc.)
│   │   ├── tests.py                # 9 comprehensive schema & integrity test cases
│   │   ├── urls.py                 # Core routing (/api/health/)
│   │   └── views.py                # Health check & JSON error responses
│   ├── venv/                       # Isolated Python 3.13 virtual environment
│   ├── manage.py                   # Django CLI utility
│   └── requirements.txt            # Python dependencies
│
├── frontend/
│   ├── css/
│   │   ├── style.css               # Design tokens, typography, calm color palette
│   │   └── components.css          # Cards, badges, health panels, alerts
│   ├── js/
│   │   ├── api.js                  # Frontend API client with fetchHealthStatus
│   │   ├── router.js               # Client-side hash router & view templates
│   │   └── app.js                  # Application bootstrap entry point
│   ├── assets/                     # Graphic resources and icons
│   └── index.html                  # Accessible HTML5 main entry point
│
├── docs/
│   └── ARCHITECTURE.md             # This architectural document
│
├── .env.example                    # Template environment variables
├── .gitignore                      # Git ignore rules for Python, IDEs, and environments
├── PROJECT_REFERENCE.md            # Comprehensive project master specification
└── README.md                       # Quick-start instructions for students & evaluators
```

---

## 2. Decoupled Three-Tier Architecture

1. **Presentation Tier (Frontend):**
   - Pure HTML5, modern CSS3, and ES6 JavaScript (zero heavy build steps needed).
   - Designed for accessibility, low sensory stress, high contrast, and screen readers.
   - Communicates strictly with the backend via `fetch` calls through `frontend/js/api.js`.

2. **Application Tier (Backend):**
   - Django 5.x with Django REST Framework (DRF).
   - Custom `User` model with Role-Based Access Control (`PARENT`, `SPECIALIST`, `ADMINISTRATOR`).
   - Handles API endpoints, cross-origin resource sharing (`django-cors-headers`), configuration loading (`python-dotenv`), and structured JSON error responses.

3. **Data Tier (Database):**
   - Normalized 3NF Relational Schema implemented in `backend/core/models.py`:
     1. `User`: Core authentication entity with roles and profile metadata.
     2. `Child`: 1-to-Many relationship (`Parent -> Children`).
     3. `SpecialistChildAssignment`: Cross-role authorization granting specialist observation access.
     4. `Activity`: Categorized catalog of developmental, sensory, and motor exercises.
     5. `ActivityLog`: Resolves M:N relationship between Child and Activity with assignment/completion status and score.
     6. `BehaviorLog`: Records incident observations, trigger context, and 1–5 intensity ratings.
     7. `AIInteraction`: Audit trail storing parent prompts, sanitized context snapshot, and AI responses.
     8. `Report`: Periodic analytical summary reports with JSON metrics.
     9. `CommunityPost` & `CommunityComment`: Peer forum entities with moderation statuses.
   - High-performance indexes on `Users.email`, `Children.parent`, `ActivityLogs.child`, `ActivityLogs.completed_at`, `AIInteractions.parent`, `AIInteractions.timestamp`, `Reports.child`, and `Reports.generated_at`.


---

## 3. Implemented API Endpoints (Week 1)

### Health Check Endpoint
* **URL:** `/api/health/` (also matches `/api/health`)
* **Method:** `GET`
* **Access:** Public (`AllowAny`)
* **Response:**
  ```json
  {
    "status": "ok",
    "project": "Social Assistant Platform for Parents of Children with ASD",
    "version": "1.0.0",
    "environment": "development",
    "timestamp": "2026-10-01T16:45:00.000000+00:00"
  }
  ```

### API Root Endpoint
* **URL:** `/api/`
* **Method:** `GET`
* **Response:**
  ```json
  {
    "name": "Social Assistant Platform API",
    "version": "1.0.0",
    "status": "operational",
    "endpoints": {
      "health": "/api/health/"
    }
  }
  ```

---

## 4. Environment Variables (`.env`)

| Variable | Default (Dev) | Description |
|---|---|---|
| `DEBUG` | `True` | Enables debug mode and CORS for all origins in development. |
| `SECRET_KEY` | *(development key)* | Django application cryptographic secret. |
| `ALLOWED_HOSTS` | `127.0.0.1,localhost` | Permitted server hostnames. |
| `CORS_ALLOWED_ORIGINS` | `http://127.0.0.1:5500,...` | Whitelisted frontend origins. |
| `DATABASE_URL` | `sqlite:///db.sqlite3` | Database connection string. |
| `AI_API_KEY` | *(empty)* | Reserved for Week 9 generative AI integration. |
