# System Architecture & Development Foundation
## Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)

**Status:** Week 1 — Project Initialization  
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
│   │   ├── settings.py             # Environment-aware settings, CORS, DRF
│   │   ├── urls.py                 # Top-level URL routing & custom error handlers
│   │   └── wsgi.py
│   ├── core/                       # Core system & health services
│   │   ├── __init__.py
│   │   ├── apps.py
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
   - Handles API endpoints, cross-origin resource sharing (`django-cors-headers`), configuration loading (`python-dotenv`), and structured JSON error responses.

3. **Data Tier (Database):**
   - Designed for 3NF relational modeling.
   - Uses SQLite for effortless local development in Week 1, with seamless transition to MySQL for final production/presentation.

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
