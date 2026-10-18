# Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)

A university graduation project that provides a web-based platform to help parents and specialists manage activities, record behavioral observations, track developmental progress, and consult an AI assistant for supportive guidance.

---

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Environment Configuration](#environment-configuration)
5. [How to Run the Backend](#how-to-run-the-backend)
6. [How to Run the Frontend](#how-to-run-the-frontend)
7. [Health-Check Verification](#health-check-verification)
8. [16-Week Development Roadmap](#16-week-development-roadmap)
9. [Documentation Reference](#documentation-reference)

---

## 1. Project Overview

Caring for children with Autism Spectrum Disorder (ASD) requires consistent routines, careful behavioral tracking, and collaborative interventions between parents and specialists. This platform provides:
* **For Parents:** Daily activity management, behavioral triggers/intensity logging, progress reports, and an AI guidance companion.
* **For Teachers & Specialists:** Authorized monitoring of assigned developmental exercises and progress analytics.
* **For Care Teams:** A unified, accessible system linking home and classroom strategies.

> ⚠️ **Medical Disclaimer:** This application provides educational and behavioral tracking support and is **not** a substitute for clinical medical diagnosis or professional psychological treatment.

---

## 2. Technology Stack

* **Backend:** Python 3.13+, Django 5.x, Django REST Framework (DRF), `django-cors-headers`, `python-dotenv`.
* **Frontend:** Semantic HTML5, Vanilla CSS3 (calm, accessible, sensory-friendly palette), Modern JavaScript (ES Modules).
* **Database:** MySQL / MariaDB (XAMPP on localhost:3306) with automated fallback to SQLite.
* **Architecture:** Three-Tier Decoupled Architecture (Frontend ↔ RESTful API ↔ Relational Database).


---

## 3. Project Structure

```text
Social Assistant Final Project/
├── backend/
│   ├── config/             # Django settings, WSGI/ASGI, top-level URLs
│   ├── core/               # Core app (health check view, root API)
│   ├── venv/               # Isolated Python virtual environment
│   ├── manage.py           # Django management CLI
│   └── requirements.txt    # Backend dependencies
│
├── frontend/
│   ├── css/
│   │   ├── style.css       # Global design tokens and calm layout
│   │   └── components.css  # Cards, status badges, health check panels
│   ├── js/
│   │   ├── api.js          # API client (fetches /api/health/)
│   │   ├── router.js       # Client-side hash routing (Home, Modules, About)
│   │   └── app.js          # Main frontend entry point
│   ├── assets/             # Icons and visual assets
│   └── index.html          # Accessible HTML5 landing page
│
├── docs/
│   └── ARCHITECTURE.md     # Technical specification & system design
│
├── .env.example            # Environment variables template
├── .gitignore              # Git ignore rules for Python, venv, and IDE files
├── PROJECT_REFERENCE.md    # Master university specification & 3NF ERD
└── README.md               # This project manual
```

---

## 4. Environment Configuration
 
1. In the project root, copy `.env.example` to create your local `.env`:
   ```bash
   cp .env.example .env
   ```
2. The default `.env` is pre-configured to connect to **XAMPP MySQL**:
   ```ini
   DEBUG=True
   SECRET_KEY=django-insecure-development-key-change-in-production-graduation-project
   ALLOWED_HOSTS=127.0.0.1,localhost,0.0.0.0
   DATABASE_URL=mysql://root:@127.0.0.1:3306/social_assistant_db
   ```
3. **Start XAMPP MySQL**: Open XAMPP Control Panel and click **Start** next to MySQL (or run `C:\xampp\mysql_start.bat`).
4. **Automated Setup (Optional - One Step)**:
   You can run the automated setup script to verify connection, create `social_assistant_db`, apply migrations, and seed data:
   * Double-click `setup_xampp_mysql.bat` (in project root) OR:
     ```powershell
     python backend\setup_mysql.py
     ```

---

## 5. How to Run the Backend

### Fast Option (Windows):
Simply double-click **`run_backend.bat`** in the project root!

### Manual Option:
1. **Open a terminal** and navigate to the project directory:
   ```bash
   cd "Social Assistant Final Project"
   ```

2. **Activate the virtual environment**:
   * Windows (PowerShell):
     ```powershell
     .\backend\venv\Scripts\Activate.ps1
     ```
   * Windows (CMD):
     ```cmd
     backend\venv\Scripts\activate.bat
     ```
   * macOS / Linux:
     ```bash
     source backend/venv/bin/activate
     ```

3. **Apply database migrations**:
   ```bash
   python backend/manage.py migrate
   ```

4. **Seed development data** (creates Admin, Parent, Specialist, Children, Activities, Logs):
   ```bash
   python backend/manage.py seed_data
   ```

5. **Run automated database tests** (validates 51 schema, auth, and API test cases):
   ```bash
   python backend/manage.py test
   ```

6. **Start the Django development server**:
   ```bash
   python backend/manage.py runserver 127.0.0.1:8000
   ```
   The backend will be available at: `http://127.0.0.1:8000/`  
   The Django Admin portal is at: `http://127.0.0.1:8000/admin/`

---

## 6. How to Run the Frontend

You can run the frontend using any lightweight HTTP server or VS Code Live Server:

### Option A: Using Python's built-in HTTP server (Recommended & Simplest)
Open a second terminal window:
```bash
cd "Social Assistant Final Project/frontend"
python -m http.server 5500
```
Open your browser to: **`http://127.0.0.1:5500/`**

### Option B: Using VS Code Live Server
Right-click on `frontend/index.html` in VS Code and select **"Open with Live Server"**.

---

## 7. Health-Check Verification

The backend exposes a dedicated health check endpoint:
* **URL:** `GET http://127.0.0.1:8000/api/health/`
* **Expected Response (`200 OK`):**
  ```json
  {
    "status": "ok",
    "project": "Social Assistant Platform for Parents of Children with ASD",
    "version": "1.0.0",
    "environment": "development",
    "timestamp": "2026-10-01T..."
  }
  ```

When you open the frontend at `http://127.0.0.1:5500/`, it automatically queries `/api/health/` and displays a live **"Connected (Status: OK)"** green pulse badge.

---

## 8. Database Architecture & Seed Dataset

The system implements a normalized 3NF relational design across 9 core entities:
* **Users:** Roles (`PARENT`, `SPECIALIST`, `ADMINISTRATOR`) with hashed passwords and profile metadata.
* **Children:** Linked 1:N with parents, storing diagnosis levels and sensory triggers.
* **Specialist Assignments:** Grants verified specialists observation privileges over specific children.
* **Activities:** Categorized catalog (Sensory, Social, Communication, Motor, Daily Living).
* **Activity Logs:** Resolves M:N relationship between Child and Activity with completion scoring.
* **Behavior Logs:** Logs incident descriptions, triggers, interventions, and 1–5 intensity levels.
* **AI Interactions:** Audit log storing parent queries, sanitized context, and educational advice with medical disclaimers.
* **Reports:** Progress synthesis with JSON metrics (completion rates, average scores).
* **Community:** Forum posts with moderation approval workflows and threaded comments.

### Default Seed Credentials
| Role | Email | Password | Details |
|---|---|---|---|
| **Admin** | `admin@socialassistant.org` | `AdminPassword123!` | System moderator & staff access |
| **Parent** | `sarah.parent@example.com` | `ParentPassword123!` | Parent of Rayan (L2) & Lina (L1) |
| **Specialist** | `dr.khalid@example.com` | `SpecialistPassword123!` | Pediatric behavioral therapist |

---

## 9. 16-Week Development Roadmap

* **✅ Week 1:** Project initialization, clean structure, frontend/backend setup, health check API.
* **✅ Week 2:** Database design, 3NF schema modeling, migrations, admin portal, and seed dataset.
* **✅ Week 3:** Backend architecture, API v1 foundation, service layer, serializers, validation, and error envelopes.
* **✅ Week 4:** Authentication, JWT token lifecycle, password security (PBKDF2/SHA256), and role-based access control (Parent, Specialist, Admin).
* **✅ Week 5 (Completed):** Parent and child profile module (Full Child CRUD, profile updates, strict ownership authorization, DSM-5 diagnostic tracking, and reference UI alignment).
* **⏳ Week 6 (Next):** Activity library module.
* **⏳ Week 7:** Activity assignment and completion tracking.
* **⏳ Week 8:** Behavior tracking and incident logging.
* **⏳ Week 9:** AI chatbot integration.
* **⏳ Week 10:** AI safety guardrails and personalization.
* **⏳ Week 11:** Progress analytics (Pandas / NumPy).
* **⏳ Week 12:** Automated progress reports.
* **⏳ Week 13:** Teacher / Specialist dashboard.
* **⏳ Week 14:** Community forum and help center.
* **⏳ Week 15:** Security audit and system integration testing.
* **⏳ Week 16:** Final deployment and presentation preparation.

---

## 10. Automated Testing

Run the full automated test suite (51 passing tests across schema integrity, API endpoints, authentication, RBAC security, and child profile CRUD):
```bash
python backend/manage.py test core api
```
* **Core Tests (9 tests):** Validates 3NF database schema, constraints, cascading rules, and seed verification.
* **API Tests (42 tests):** Validates registration, password strength, duplicate email handling, login credential checks, JWT signature verification, token expiration, profile retrieval/update, horizontal privilege isolation (anti-IDOR), and complete Child profile CRUD with DSM-5 diagnostic categories and future DOB guards.

---

## 11. Documentation Reference

* **🎓 Mid-Evaluation Interactive Slide Deck (Weeks 1–5):**  
  👉 **[docs/mid_evaluation_presentation.html](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/mid_evaluation_presentation.html)**
* **📋 Mid-Evaluation Presentation Defense Manual & Committee Script (Weeks 1–5):**  
  👉 **[docs/MID_EVALUATION_PRESENTATION_MANUAL.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/MID_EVALUATION_PRESENTATION_MANUAL.md)**
* Milestone Progress Report (Week 5 - Parent & Child Profiles):  
  👉 **[docs/WEEK_5_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_5_PROGRESS_REPORT.md)**
* Milestone Progress Presentation (Weeks 1–3 Interactive Slide Deck):  
  👉 **[docs/presentation_week_3.html](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/presentation_week_3.html)**
* Complete REST API specification (endpoints, request/response schemas, validation rules, JWT auth):  
  👉 **[docs/API_DOCUMENTATION.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/API_DOCUMENTATION.md)**
* Milestone Progress Report (Week 4 - Authentication & RBAC):  
  👉 **[docs/WEEK_4_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_4_PROGRESS_REPORT.md)**
* Milestone Progress Report (Week 3 - Backend Architecture & API Foundation):  
  👉 **[docs/WEEK_3_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_3_PROGRESS_REPORT.md)**
* Milestone Progress Report (Weeks 1 & 2):  
  👉 **[docs/WEEK_2_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_2_PROGRESS_REPORT.md)**
* Technical system architecture reference:  
  👉 **[docs/ARCHITECTURE.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/ARCHITECTURE.md)**
* Master university project specification & 3NF ERD:  
  👉 **[PROJECT_REFERENCE.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/PROJECT_REFERENCE.md)**



