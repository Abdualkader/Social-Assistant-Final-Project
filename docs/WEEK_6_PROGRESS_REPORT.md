# Week 6 — Activity Library Progress Report
**Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)**
*Date: October 2026 | Milestone: Week 6 Completed*

---

## 1. Executive Summary & Purpose
During **Week 6**, the **Activity Library** module was fully implemented, providing parents and clinical specialists with a curated, sensory-safe, and data-driven repository of developmental activities.

The Activity Library is engineered to:
- Support children's learning, sensory regulation, communication, motor, and cognitive development.
- Provide data-driven categorization and multi-level difficulty tagging without hardcoding choices.
- Deliver lightning-fast, debounced keyword search across titles, descriptions, and clinical learning objectives.
- Supply accessible, structured activity detail pages with step-by-step guidance, sensory pacing tips, and clear developmental objectives.
- Strict scope isolation: In adherence to the incremental delivery plan, **no activity assignment, completion tracking, scoring, or progress calculation** was implemented this week (reserved for Week 7+).

---

## 2. Activity Module Architecture

### 2.1 Preserved Database Architecture (3NF)
The relational `Activity` model in `core/models.py` adheres to strict Third Normal Form (3NF) and the Doctors' Database Requirements:
- `id` (BigAutoField, Primary Key)
- `title` (CharField, max_length=200, indexed)
- `category` (CharField, max_length=20, choices: `COMMUNICATION`, `SOCIAL`, `MOTOR`, `SENSORY`, `COGNITIVE`, `DAILY_LIVING`)
- `difficulty` (CharField, max_length=10, choices: `EASY`, `MEDIUM`, `HARD`)
- `description` (TextField)
- `learning_objectives` (TextField)
- `created_at` (DateTimeField, auto_now_add=True)

### 2.2 Service Layer (`backend/api/services/activity_service.py`)
- **`ActivityService.get_activities(category=None, difficulty=None, search=None)`**:
  - Dynamically constructs querysets utilizing Django `Q` objects for multi-field case-insensitive searching across `title`, `description`, and `learning_objectives`.
  - Supports independent or combined category and difficulty filters.
- **`ActivityService.get_activity_by_id(activity_id)`**:
  - Safe retrieval with standard 404 handling.
- **`ActivityService.get_categories_meta()`**:
  - Exposes data-driven choice metadata with English and Arabic labels, visual icons, and badge colors.

### 2.3 Serializer Layer (`backend/api/serializers/activity_serializers.py`)
- **`ActivitySerializer`**:
  - Serializes all model fields with ISO 8601 timestamps.
  - Dynamically computes localized representations: `category_ar`, `difficulty_ar`, and sensory-friendly visual `icon`.

---

## 3. Backend API Endpoints & Filter Documentation

All endpoints are standardized under `/api/v1/` and enforce stateless JWT Bearer token authentication.

| Method | Endpoint | Access | Description & Query Parameters |
|---|---|---|---|
| `GET` | `/api/v1/activities/` | `PARENT`, `SPECIALIST`, `ADMIN` | List activities with search and filters.<br>• `category`: Filter by category (e.g., `COMMUNICATION`, `SENSORY`)<br>• `difficulty`: Filter by difficulty (`EASY`, `MEDIUM`, `HARD`)<br>• `search` / `q`: Multi-field keyword query<br>Returns activities list + `meta` with categories/difficulties |
| `GET` | `/api/v1/activities/<id>/` | `PARENT`, `SPECIALIST`, `ADMIN` | Get full details of a specific activity by ID. Returns 404 if not found. |
| `GET` | `/api/v1/activities/categories/` | `PARENT`, `SPECIALIST`, `ADMIN` | Returns data-driven metadata of all categories and difficulties with icons and Arabic translations. |

*Note: URL patterns support both trailing slash and non-trailing slash routes.*

---

## 4. UI Structure & Components

```text
Activity Library
│
├── Search & Filter Toolbar
│     ├── Keyword Search (debounced input with live icon)
│     ├── Category Dropdown Filter
│     ├── Difficulty Dropdown Filter
│     ├── Reset Filters Button
│     └── Category Quick-Select Pills (All, Communication, Social, Motor, Sensory, Cognitive, Daily Living)
│
├── Activity Catalog Grid
│     ├── Results Counter ("Showing X of Y activities")
│     ├── Empty State (responsive icon, helpful message, and reset filter action)
│     └── Activity Cards
│           ├── Header (Category Badge + Difficulty Pill + Icon Box)
│           ├── Title
│           ├── Description (3-line clamped)
│           ├── Learning Objectives Preview (highlighted blue bar)
│           └── Footer ("View Full Guide →" button)
│
└── Activity Details View
      ├── Breadcrumb Navigation (`Dashboard / Activities / [Title]`)
      ├── Back Button (`← Back to Activity Library`)
      ├── Hero Card (Category tag, difficulty pill, creation timestamp, title)
      ├── Activity Overview & Clinical Guidance Card
      ├── Learning Objectives Card (highlighted green success card)
      ├── Autism Sensory & Pacing Considerations Card (warm yellow tip box)
      └── Week 6 Milestone Notice (explaining assignment workflows will be activated in Week 7)
```

### New Frontend Files:
1. **`frontend/js/components/activityListComponent.js`**:
   - Manages state for search, active category, active difficulty, and fetched activities.
   - Provides skeleton loading states, debounced search (250ms), and error banners.
2. **`frontend/js/components/activityDetailsComponent.js`**:
   - Fetches activity details by ID, parses objectives and guidance, and handles 404/invalid ID states with a return button.
3. **`frontend/js/api.js`**:
   - Added `api.getActivities({ category, difficulty, search })`, `api.getActivity(id)`, and `api.getActivityCategories()`.
4. **`frontend/js/router.js`**:
   - Added `#/activities` route and dynamic regex route `#/activities/:id`.
   - Wired Activity Library into dashboard sidebar navigation and overview banner.
   - Protected routes guarded with JWT authentication checks.
5. **`frontend/css/components.css`**:
   - Added 320+ lines of sensory-friendly styling for toolbars, pills, cards, badges, and detail views.

---

## 5. Development Sample Data
12 realistic fictional developmental exercises were seeded into MySQL database (`social_assistant_db`) via `python manage.py seed_data`:

| # | Activity Title | Category | Difficulty | Primary Clinical Objective |
|---|---|---|---|---|
| 1 | Morning Sensory Calm & Color Block Sorting | `SENSORY` | `EASY` | Gentle bilateral tactile stimulation and calm transition |
| 2 | Sensory Water Play with Floating Objects | `SENSORY` | `EASY` | Tactile desensitization to wet surfaces and temperature |
| 3 | Heavy Work Blanket Roll & Joint Compression | `SENSORY` | `MEDIUM` | Proprioceptive deep pressure input for nervous system regulation |
| 4 | Practice Greeting and Wave | `COMMUNICATION` | `EASY` | Initiating simple greetings and eye gaze reciprocity |
| 5 | Picture Exchange (PECS) Snack Request | `COMMUNICATION` | `MEDIUM` | Functional non-verbal communication and intent signaling |
| 6 | Two-Step Audio Directions Game | `COMMUNICATION` | `HARD` | Receptive language auditory processing and memory retention |
| 7 | Mirror Emotion Mimicry | `SOCIAL` | `EASY` | Facial expression recognition and emotional empathy |
| 8 | Turn-Taking Board Game with Soft Die | `SOCIAL` | `MEDIUM` | Social reciprocity and patient waiting for peers |
| 9 | Finger Pinch & Playdough Sculpting | `MOTOR` | `EASY` | Pincer grasp strengthening and intrinsic hand muscle control |
| 10 | Obstacle Balance Course | `MOTOR` | `HARD` | Vestibular balance, motor planning, and spatial awareness |
| 11 | Color & Shape Matrix Sorting | `COGNITIVE` | `MEDIUM` | Visual discrimination, category classification, and cognitive flexibility |
| 12 | Visual Schedule Teeth Brushing Routine | `DAILY_LIVING` | `EASY` | Sequential hygiene habit formation and task completion independence |

---

## 6. Testing & Quality Verification

### 6.1 Automated Test Suite (`backend/api/tests.py`)
All 63 automated tests pass with 100% success rate:
- **`test_parent_can_list_activities`**: Verifies authenticated parents receive the activity list and choice metadata.
- **`test_specialist_can_list_activities`**: Verifies specialists have read access to browse activities.
- **`test_unauthenticated_activity_browsing_blocked`**: Confirms unauthenticated requests receive `401 Unauthorized`.
- **`test_filter_activities_by_category`**: Verifies exact matching on category filter.
- **`test_filter_activities_by_difficulty`**: Verifies exact matching on difficulty filter.
- **`test_search_activities_by_title_keyword`**: Verifies multi-word keyword matching in titles.
- **`test_search_activities_by_learning_objective_keyword`**: Verifies search matching in learning objectives.
- **`test_combined_category_difficulty_and_search_filter`**: Confirms composite filtering works accurately.
- **`test_empty_search_results_handled_gracefully`**: Verifies empty array return with 200 OK.
- **`test_get_activity_details_success`**: Validates activity detail response schema, Arabic translations, and icons.
- **`test_get_nonexistent_activity_returns_404`**: Verifies invalid IDs return standard 404 envelope.
- **`test_activity_categories_metadata_endpoint`**: Verifies the categories metadata API.

### 6.2 Full Test Suite Results:
```text
Creating test database for alias 'default'...
...............................................................
----------------------------------------------------------------------
Ran 63 tests in 200.980s

OK
Destroying test database for alias 'default'...
```

---

## 7. Files Changed / Added

| File | Status | Description |
|---|---|---|
| `backend/api/services/activity_service.py` | Modified | Added multi-field search and category metadata helper |
| `backend/api/serializers/activity_serializers.py` | Modified | Added Arabic localized choices and category icons |
| `backend/api/views/activity_views.py` | Modified | Added list filtering, details view, and categories metadata endpoint |
| `backend/api/urls.py` | Modified | Registered activities endpoints (list, detail, categories) |
| `backend/core/management/commands/seed_data.py` | Modified | Seeded 12 comprehensive developmental activities |
| `backend/api/tests.py` | Modified | Added `ActivityLibraryTests` class with 12 tests |
| `frontend/js/components/activityListComponent.js` | Created | Activity catalog component with search and filters |
| `frontend/js/components/activityDetailsComponent.js` | Created | Activity details component with sensory guidance |
| `frontend/js/api.js` | Modified | Added activity API client methods |
| `frontend/js/router.js` | Modified | Added routes, sidebar items, and tab mounting |
| `frontend/css/components.css` | Modified | Added responsive styles for activity cards and details |
| `frontend/index.html` | Modified | Added Activities navigation link in header |
| `social_assistant_db.sql` | Modified | Fresh MySQL dump with Week 6 activities |
| `backend/social_assistant_db.sql` | Modified | Backend copy of database dump |

---

## 8. Next Week Preview (Week 7)
In **Week 7**, we will implement:
- **Activity Assignment**: Allowing parents and linked specialists to assign specific activities to a child's weekly schedule.
- **Activity Completion & Logging**: Recording completion timestamps, child engagement levels, duration, and parent/therapist observational notes.
- **Activity Scores & Performance Ratings**: Structured 1–5 scoring and sensory response tracking.
