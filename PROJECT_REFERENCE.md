# PROJECT REFERENCE MANUAL
# Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)

> **Project Classification:** University Graduation Project  
> **Target Scope:** Realistic, clean, demonstrable full-stack web application  
> **Philosophy:** Avoid enterprise over-engineering; prioritize clarity, stability, accessibility, and weekly incremental delivery.

---

## 1. Project Overview & Objectives

The **Social Assistant Platform** is a specialized web-based application designed to empower parents of children diagnosed with Autism Spectrum Disorder (ASD). It enables parents to track daily routines, log behavioral observations, assign developmental activities, monitor progress through automated reports, interact with an AI guidance assistant, and connect with a supportive community and educators/specialists.

### Key Beneficiary Roles
1. **Parent (Primary User):**
   - Account creation, profile management, and child profile administration.
   - Browse activity library, assign activities to children, and record scores/completion.
   - Record behavioral observations (triggers, intensity, context).
   - Track developmental milestones and view generated analytical progress reports.
   - Consult an AI Assistant for parenting tips and de-escalation strategies (with medical disclaimers).
   - Engage with community discussions and peer support.
2. **Teacher / Specialist (Professional User):**
   - Secure login and authorization to view linked child profiles.
   - Monitor assigned activities, review completion history, and evaluate behavior patterns.
   - Access progress metrics and generated reports to align school/clinic interventions with home.
3. **Administrator (System Moderator):**
   - Manage user accounts, role permissions, and platform-wide activity definitions.
   - Moderate community posts, categories, and flagged interactions.

---

## 2. Core Functional Modules (16 Modules)

| # | Module | Core Responsibilities |
|---|---|---|
| **1** | **Authentication** | Registration, login, password hashing, session/JWT token lifecycle, password recovery. |
| **2** | **User Management** | Role assignment (`Parent`, `Teacher/Specialist`, `Admin`), status tracking. |
| **3** | **Parent Profile** | Personal information, contact details, communication preferences. |
| **4** | **Child Profile** | Profile details, date of birth, ASD diagnosis level, sensory preferences, developmental notes. |
| **5** | **Activity Library** | Categorized developmental exercises (Communication, Motor Skills, Social, Cognitive), difficulty, objectives. |
| **6** | **Activity Assignment** | Assigning specific activities to individual children with scheduling/frequency targets. |
| **7** | **Activity Logs & Completion** | Recording completion status, execution time, scores, parent feedback/notes. |
| **8** | **Behavior Logging** | Documenting incidents, triggers, behaviors, intensity scale (1–5/1–10), calming strategies used, timestamps. |
| **9** | **Progress Tracking** | Aggregating activity scores, frequency of behaviors, and trend metrics over time. |
| **10** | **AI Assistant** | Conversational guidance agent receiving context (child age, situation) and offering supportive tips. |
| **11** | **AI Interaction History** | Audit log of previous queries and AI suggestions for review and longitudinal insight. |
| **12** | **Progress Reports** | Periodic summary generation (weekly/monthly) combining behavioral trends and activity metrics. |
| **13** | **Teacher/Specialist Dashboard**| Dedicated portal for authorized professionals to observe progress and support collaborative care. |
| **14** | **Community & Peer Support** | Forum/discussions categorized by topic, question-and-answer threads, parent experiences. |
| **15** | **Help & Support** | Knowledge base, platform usage guides, emergency hotlines/professional directory references. |
| **16** | **Security & Access Control** | Strict RBAC ensuring parents only access their own children, and specialists only access authorized children. |

---

## 3. Recommended System Architecture

The project follows a **Decoupled Three-Tier Architecture**:

```
+-------------------------------------------------------------+
|                      PRESENTATION TIER                      |
|   HTML5 / CSS3 / Vanilla JavaScript (Component-based UI)    |
|   - Responsive, Accessible, Calm Color Scheme               |
|   - Form Validation, Dashboards, API Fetch Client           |
+------------------------------+------------------------------+
                               | REST API (JSON)
                               v
+-------------------------------------------------------------+
|                      APPLICATION TIER                       |
|   Python Backend (Django + DRF or Flask RESTful API)        |
|   - Business Logic & Authentication (JWT / Session)         |
|   - Role-Based Access Control (RBAC)                        |
|   - Generative AI Integration (Prompt Builder & Disclaimers)|
|   - Analytics & Report Generation (Pandas / NumPy)          |
+------------------------------+------------------------------+
                               | ORM / Parameterized Queries
                               v
+-------------------------------------------------------------+
|                          DATA TIER                          |
|   Relational Database (MySQL / SQLite for dev, 3NF design)  |
|   - Tables: Users, Children, Activities, Logs, Reports, etc.|
|   - Strict Foreign Key Constraints & Data Integrity         |
+-------------------------------------------------------------+
```

### Architectural Rules
- The frontend **never** connects directly to the database. All operations must pass through authenticated backend API endpoints.
- Keep business logic inside backend service layers or viewsets, avoiding bloated frontend scripts.
- The system must remain lightweight, maintainable, and easy to run locally on a developer machine.

---

## 4. Technology Stack Decisions

| Layer | Recommended Choice | Rationale |
|---|---|---|
| **Backend** | Python (Django & Django REST Framework) | Built-in authentication, ORM, admin panel for moderation, security features out-of-the-box, easy migrations. |
| **Frontend** | HTML5, CSS3, Modern JavaScript | Low cognitive load, high accessibility, easy styling tailored for autism-friendly UX, zero complex bundle requirements. |
| **Database** | SQLite (Dev) / MySQL (Graduation Demo) | Fully compliant 3NF relational modeling, robust foreign keys, easy export/import for evaluation. |
| **AI Integration** | Generative AI API (e.g., Google Gemini API or OpenAI API) | Generates context-aware, empathetic parenting advice with safety system prompts. |
| **Data Processing** | Pandas, NumPy | Simplifies progress calculation, rolling averages for behavior intensity, report data prep. |
| **Environment** | Python `venv`, `.env` for secrets | Clear isolation, reproducible setup, secure credential storage. |

---

## 5. Normalized Relational Database Schema (3NF)

```mermaid
erDiagram
    USERS ||--o{ CHILDREN : "parents"
    USERS ||--o{ COMMUNITY_POSTS : "authors"
    USERS ||--o{ COMMUNITY_COMMENTS : "writes"
    USERS ||--o{ AI_INTERACTIONS : "submits"
    USERS ||--o{ SPECIALIST_ASSIGNMENTS : "monitors"
    CHILDREN ||--o{ SPECIALIST_ASSIGNMENTS : "assigned_to"
    CHILDREN ||--o{ ACTIVITY_LOGS : "performs"
    CHILDREN ||--o{ BEHAVIOR_LOGS : "exhibits"
    CHILDREN ||--o{ PROGRESS_REPORTS : "evaluates"
    ACTIVITIES ||--o{ ACTIVITY_LOGS : "logged_in"
    COMMUNITY_POSTS ||--o{ COMMUNITY_COMMENTS : "has"

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role "PARENT, SPECIALIST, ADMIN"
        string phone
        datetime created_at
    }

    CHILDREN {
        int id PK
        int parent_id FK
        string name
        date date_of_birth
        string diagnosis_level "Level 1, Level 2, Level 3, etc."
        text sensory_notes
        datetime created_at
    }

    ACTIVITIES {
        int id PK
        string title
        string category "Social, Motor, Cognitive, Language"
        text description
        string difficulty "Easy, Medium, Hard"
        text learning_objectives
        datetime created_at
    }

    ACTIVITY_LOGS {
        int id PK
        int child_id FK
        int activity_id FK
        int assigned_by_user_id FK
        string status "Assigned, In_Progress, Completed"
        int score "0-100 or 1-5"
        text notes
        datetime scheduled_for
        datetime completed_at
    }

    BEHAVIOR_LOGS {
        int id PK
        int child_id FK
        string behavior_type
        text trigger_description
        text context_description
        int intensity "1 to 5"
        text intervention_used
        datetime observation_timestamp
    }

    AI_INTERACTIONS {
        int id PK
        int user_id FK
        int child_id FK "Nullable"
        text parent_query
        text ai_response
        text child_context_snapshot
        datetime timestamp
    }

    PROGRESS_REPORTS {
        int id PK
        int child_id FK
        date period_start
        date period_end
        json summary_metrics
        text qualitative_notes
        datetime generated_at
    }

    COMMUNITY_POSTS {
        int id PK
        int author_id FK
        string category
        string title
        text content
        boolean is_moderated
        datetime created_at
    }

    COMMUNITY_COMMENTS {
        int id PK
        int post_id FK
        int author_id FK
        text content
        datetime created_at
    }

    SPECIALIST_ASSIGNMENTS {
        int id PK
        int specialist_id FK
        int child_id FK
        boolean is_approved
        datetime granted_at
    }
```

---

## 6. Security & Safety Guidelines

1. **Authentication & Password Security:**
   - Password hashing via standard library mechanisms (`PBKDF2`, `bcrypt`, or Django's built-in hasher).
   - Session/JWT based tokens with strict expiry and cookie security.
2. **Access Control (Authorization):**
   - Parents must **only** access child records where `child.parent_id == request.user.id`.
   - Specialists must **only** access children where an active, approved `SPECIALIST_ASSIGNMENT` exists.
   - System Admins hold moderation and user management privileges only.
3. **Environment Security:**
   - Secret keys, database credentials, and AI API keys must reside in `.env`.
   - Never commit `.env` to source control. Provide `.env.example`.
4. **AI Safety & Medical Disclaimer Policy:**
   - **Crucial Rule:** The AI Assistant is an educational/supportive companion, **not** a healthcare provider or diagnostic engine.
   - Every AI prompt must inject a system instruction enforcing an empathetic, calm tone with safety guardrails.
   - Every AI response returned to the UI **must** display an explicit disclaimer:
     > *"Disclaimer: This advice is for informational and educational support only and is not a substitute for professional medical, behavioral, or psychological diagnosis or treatment."*

---

## 7. UI/UX Principles for ASD Context

- **Calm, High-Contrast Palette:** Soft blues, muted teals, warm neutrals. Avoid screaming neon, high-saturation reds, or harsh clashing colors.
- **Minimal Sensory Overload:** Avoid flashing animations, unexpected popups, auto-playing sounds, or disruptive modals.
- **Clarity & Simplicity:** Clear typography, descriptive buttons, straightforward forms with inline validation.
- **Accessibility:** Screen-reader friendly semantic HTML5 (`<main>`, `<nav>`, `<article>`, `<section>`), `aria-` attributes, and full keyboard navigability.

---

## 8. 16-Week Roadmap Summary

```
Week  1: Project Setup, Environment & Base Directory Structure
Week  2: Database Modeling, Schema Normalization (3NF) & Migrations
Week  3: Backend Architecture & REST API Foundation
Week  4: Authentication & Role-Based Access Control (RBAC)
Week  5: Parent & Child Profile Management Module
Week  6: Activity Library Management
Week  7: Activity Scheduling, Assignment & Completion Logging
Week  8: Behavior Tracking & Incident Logging
Week  9: AI Assistant Integration & Conversational Flow
Week 10: AI Safety Guardrails, Personalization & Context Filtering
Week 11: Progress Analytics & Metric Calculations (Pandas/NumPy)
Week 12: Automated Progress Report Generation
Week 13: Specialist/Teacher Dashboard & Child Link Authorization
Week 14: Community Forum, Discussions & Moderation Workflow
Week 15: Security Audit, Data Validation & System-wide Integration Testing
Week 16: Final Polish, Demo Data Seeding, Deployment & Presentation Prep
```

---

## 9. Developer Workflow Rules

For each task or weekly module prompt:
1. **Inspect First:** Check existing files and database migrations before coding.
2. **Incremental Implementation:** Implement **only** the features assigned to the active week/scope.
3. **Verify Functionality:** Run server, verify HTTP response codes, and test database constraints.
4. **Preserve Continuity:** Do not rewrite functioning modules; extend and link components gracefully.
5. **Clear Reporting:** Summarize changes, affected files, run commands, and preview next steps.
