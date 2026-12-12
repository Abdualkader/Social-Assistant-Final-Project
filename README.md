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
* **Frontend:** Semantic HTML5, Vanilla CSS3 (calm, accessible, sensory-friendly palette), Modern JavaScript (ES Modules), Google Fonts (`Plus Jakarta Sans`, `Cairo`, `Tajawal`).
* **Internationalization (i18n):** Complete bilingual support (Arabic `ar` & English `en`) with dynamic bidirectional layout switching (`dir="rtl"` / `dir="ltr"`), persistent preferences, and zero hardcoded text.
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

## ⚡ 1-Click All-in-One Launcher (Recommended)

To automatically **check requirements, install missing packages, set up the database, and run both Backend & Frontend**:

* **Windows:** Double-click **`start_app.bat`** in the project root.
* **Or via Terminal (Cross-Platform):**
  ```bash
  python run_app.py
  ```

This script automatically:
1. Validates Python environment (>= 3.10).
2. Verifies / creates the virtual environment (`backend/venv`).
3. Downloads and installs all missing dependencies from `requirements.txt`.
4. Checks MySQL (port 3306) and starts XAMPP MySQL automatically, with smart fallback to SQLite (`db.sqlite3`).
5. Applies migrations and seeds initial demonstration data.
6. Concurrently starts Backend (`http://127.0.0.1:8000/`) and Frontend (`http://127.0.0.1:5500/`).
7. Opens your web browser automatically to the running platform.

---

## 5. How to Run the Backend (Manual Option)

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

## 8. Database Architecture & Defense Seed Dataset

The system implements a normalized 3NF relational design across 11 core entities, strictly aligned with university committee requirements:
* **Users (`core_user`):** Unified user entity with roles (`PARENT`, `SPECIALIST`, `ADMINISTRATOR`), hashed passwords, and `last_login` timestamp tracking. Prevents redundant table proliferation.
* **Login Logs (`core_loginlog`):** Audit trail of every successful authentication and registration session (`user_id`, `ip_address`, `user_agent`, `status`, `login_timestamp`).
* **Children (`core_child`):** Weak entity dependent on Parent via `parent_id` FK with composite constraint `unique_together = ('parent', 'name')` to guarantee zero duplication.
* **Specialist Assignments (`core_specialistchildassignment`):** Explicit M:N relationship link granting specialists observation access over specific children.
* **Activities (`core_activity`):** Categorized developmental exercises (Sensory, Social, Communication, Motor, Daily Living).
* **Activity Logs (`core_activitylog`):** Child activity execution, completion status, and scores (0–100%).
* **Behavior Logs (`core_behaviorlog`):** Incident logging (triggers, context, sensory overload, 1–5 intensity levels, and calming interventions).
* **AI Interactions (`core_aiinteraction`):** Audit log storing parent queries, sanitized context snapshots, and educational guidance with safety disclaimers.
* **Reports (`core_report`):** Progress synthesis with structured JSON metrics and qualitative analysis.
* **Community Posts & Comments (`core_communitypost`, `core_communitycomment`):** Threaded peer support discussions between parents and specialists.

### Defense Demonstration Dataset (1 Row Per Table Mode)
As requested by the evaluators, the demonstration database is pre-loaded with **strictly 1 record per domain table**:
* **1 Father (أب):** أحمد المنصور (`ahmed.father@example.com` / `ParentPassword123!`)
* **1 Doctor (دكتور):** د. خالد الغامدي (`dr.khalid@example.com` / `SpecialistPassword123!`)
* **1 Child (طفل):** ريان أحمد المنصور (ابن أحمد، تشخيص المستوى الأول)
* **1 Assignment:** Dr. Khalid assigned to monitor Rayan
* **1 Activity:** ركن التهدئة الحسي (Sensory Calming Corner)
* **1 Activity Log:** Rayan completed sensory activity with score 90%
* **1 Behavior Log:** Sensory overload observation (Intensity 3/5)
* **1 AI Interaction:** Father Ahmed consulting the AI assistant regarding sensory triggers
* **1 Progress Report:** Monthly progress report for Rayan
* **1 Community Post:** Father Ahmed asking about bedtime calming routines
* **1 Community Comment:** Dr. Khalid advising on visual timers
* **1 Login Log:** Recorded authentication audit record

### Demonstration Credentials
| Role | User Name | Email | Password | Details |
|---|---|---|---|---|
| **Parent (Father / أب)** | أحمد المنصور | `ahmed.father@example.com` | `ParentPassword123!` | Father of Rayan (Single child demo) |
| **Specialist (Doctor / دكتور)** | د. خالد الغامدي | `dr.khalid@example.com` | `SpecialistPassword123!` | Behavioral & ASD therapist |
| **System Admin (مدير النظام)** | System Administrator | `admin@socialassistant.org` | `AdminPassword123!` | System moderator & supervisor |
| *Legacy Fallback Parent* | سارة المنصور | `sarah.parent@example.com` | `ParentPassword123!` | Preserved for backwards test compatibility |


---

## 9. 16-Week Development Roadmap

* **✅ Week 1:** Project initialization, clean structure, frontend/backend setup, health check API.
* **✅ Week 2:** Database design, 3NF schema modeling, migrations, admin portal, and seed dataset.
* **✅ Week 3:** Backend architecture, API v1 foundation, service layer, serializers, validation, and error envelopes.
* **✅ Week 4:** Authentication, JWT token lifecycle, password security (PBKDF2/SHA256), and role-based access control (Parent, Specialist, Admin).
* **✅ Week 5:** Parent and child profile module (Full Child CRUD, profile updates, strict ownership authorization, DSM-5 diagnostic tracking, and reference UI alignment).
* **✅ Week 6:** Activity Library module (Data-driven categories, multi-field search, difficulty filtering, accessible details page, and 12 clinical developmental activities).
* **✅ Week 7:** Activity assignment and completion tracking (Authorized parent & specialist assignment, completion status, 0–100 score validation, child activity history, and interactive modals).
* **✅ Week 8:** Behavior tracking and incident logging (Controlled intensity scale 1-5, antecedents, interventions, date/intensity filtering, and child profile integration).
* **✅ Week 9:** AI Assistant & Generative AI Integration (OpenRouter free models, context sanitization, prompt safety guardrails, medical disclaimers, and interactive chat UI).
* **✅ Week 10:** AI Safety Guardrails, fallback routing, and non-clinical ethics constraints.
* **✅ Week 11:** Progress Analytics & Metric Calculations (Pandas / NumPy data processing, domain mastery, rolling averages, and developmental trend indicators).
* **✅ Week 12:** Automated Progress Reports (Narrative synthesis engine, executive metrics snapshot, clinical recommendations, and printable/PDF reports).
* **✅ Week 13:** Teacher / Specialist Dashboard & Caseload Management (Clinical cockpit, student roster, behavioral alert feeds, direct activity assignment, and Care Team link authorizations).
* **✅ Week 14 (Completed):** Community Forum & Peer Support Center (Supportive forum discussions, threaded replies, verified specialist insights, category filtering, and administrative moderation).
* **⏳ Week 15 (Next):** Security audit and system integration testing.
* **⏳ Week 16:** Final deployment and presentation preparation.

---

## 10. Automated Testing

Run the full automated test suite (138 passing tests across schema integrity, API endpoints, authentication, RBAC security, child profile CRUD, activity library, activity assignment/completion, behavior logging, AI assistant, progress analytics, progress reports, specialist caseload management, and community forum discussions):
```bash
python backend/manage.py test core api
```
* **Core Tests (9 tests):** Validates 3NF database schema, constraints, cascading rules, and seed verification.
* **API Tests (129 tests):** Validates registration, login credential checks, JWT tokens, RBAC permissions, anti-IDOR horizontal security, Child profile CRUD, Activity Library catalog & search, Activity Assignment & 0-100 Scoring, Behavior Logging with controlled intensity, AI Assistant prompt guardrails & context sanitization, Progress Analytics calculations via Pandas/NumPy, Automated Progress Report synthesis & printable layouts, Specialist Caseload Dashboard & Care Team Link Authorizations, and Community Forum Discussion Threads, Threaded Comments, Category Filters, and Moderation.

---

## 11. Documentation Reference

* **👥 Milestone Progress Report (Week 14 - Community Forum & Peer Support Center):**  
  👉 **[docs/WEEK_14_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_14_PROGRESS_REPORT.md)**
* **🩺 Milestone Progress Report (Week 13 - Specialist / Teacher Dashboard & Caseload Management):**  
  👉 **[docs/WEEK_13_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_13_PROGRESS_REPORT.md)**
* **🎯 Milestone Progress Report (Week 11 & 12 - Progress Analytics & Automated Reports):**  
  👉 **[docs/WEEK_11_12_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_11_12_PROGRESS_REPORT.md)**
* **🤖 Milestone Progress Report (Week 9 - AI Assistant & Generative AI Integration):**  
  👉 **[docs/WEEK_9_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_9_PROGRESS_REPORT.md)**
* **📊 Milestone Progress Report (Week 8 - Behavior Tracking Module):**  
  👉 **[docs/WEEK_8_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_8_PROGRESS_REPORT.md)**
* **🎯 Milestone Progress Report (Week 7 - Activity Assignment & Completion):**  
  👉 **[docs/WEEK_7_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_7_PROGRESS_REPORT.md)**
* **📋 Doctors' Evaluation & Database Requirements Documentation (تعديلات لجنة التحكيم والمشرفين):**  
  👉 **[docs/DOCTORS_REQUIREMENTS_AND_DATABASE_EDITS.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/DOCTORS_REQUIREMENTS_AND_DATABASE_EDITS.md)**
* **🎓 Mid-Evaluation Interactive Slide Deck (Weeks 1–5):**  
  👉 **[docs/mid_evaluation_presentation.html](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/mid_evaluation_presentation.html)**
* **📋 Mid-Evaluation Presentation Defense Manual & Committee Script (Weeks 1–5):**  
  👉 **[docs/MID_EVALUATION_PRESENTATION_MANUAL.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/MID_EVALUATION_PRESENTATION_MANUAL.md)**
* **🧩 Milestone Progress Report (Week 6 - Activity Library):**  
  👉 **[docs/WEEK_6_PROGRESS_REPORT.md](file:///d:/StudentsKSAProjects/Students/منصه%20لمساعده%20الاطفال/Social%20Assistant%20Final%20Project/docs/WEEK_6_PROGRESS_REPORT.md)**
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



