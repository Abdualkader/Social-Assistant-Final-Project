# Week 13 — Specialist / Teacher Dashboard & Caseload Management Progress Report
**Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)**  
*Date: November 2026 | Milestone: Week 13 Completed*

---

## 1. Executive Summary & Purpose

During **Week 13**, the **Dedicated Specialist / Teacher Dashboard & Caseload Management** module was designed, developed, secured, and integrated into the Social Assistant Platform.

### Core Objectives Delivered:
1. **Multi-Student Clinical Cockpit:**
   - Provides authorized developmental pediatricians, speech/occupational therapists, and special education teachers with a dedicated cockpit (`#/dashboard` for `SPECIALIST` role).
   - Displays real-time aggregate caseload statistics: total active students, high-intensity behavioral alerts, weekly activity completions, and pending parent authorizations.
2. **Caseload Roster & Child Monitoring:**
   - Specialists view and filter their assigned caseload roster with diagnostic classifications, parent contact info, recent activity scores, and sensory notes.
   - Direct shortcuts to view student progress analytics (`#/analytics?child_id={id}`), generate clinical progress reports (`#/reports?child_id={id}`), and assign therapeutic activities.
3. **Clinical Alert & Activity Feeds:**
   - High-intensity (Rating 4–5) behavioral incident feed allowing specialists to immediately review emotional meltdowns, antecedent triggers, and calming strategies used at home.
   - Activity completion stream displaying recent exercises performed by children across their caseload.
4. **Care Team Authorization & Link Management:**
   - Parents maintain complete custody over their child's records and can grant, approve, or revoke specialist observation permissions via an interactive **Care Team** modal.
   - Specialists can request observation access to students or be directly authorized by parents from a verified directory.

---

## 2. Relational Database Schema & Anti-IDOR Security

In accordance with graduation project specifications and strict relational database design rules (3NF):
- **Unified User Table:** Evaluators strictly required no duplicate user tables (`core_user`). Parents (`role='PARENT'`) and specialists (`role='SPECIALIST'`) reside in the same table.
- **Specialist Profile (`core_specialistprofile`):** 1:1 relation to `core_user` containing license numbers, clinical specializations (Speech Therapy, ABA, Occupational Therapy, Child Psychology), clinic affiliations, and phone numbers.
- **M:N Caseload Assignments (`core_specialistchildassignment`):** Links `SpecialistProfile` and `Child` with:
  - `is_approved`: Boolean flag indicating whether the parent approved the link.
  - `requested_by`: Records whether the parent initiated the link (auto-approved) or the specialist requested it (pending parent approval).
  - `notes`: Clinical engagement notes.
  - `created_at` / `updated_at`: Audit timestamps.
- **Strict Anti-IDOR Access Control:**
  - Specialists cannot view any child, activity log, behavioral incident, or progress report unless an **approved** assignment exists in `core_specialistchildassignment`.
  - Parents can only view/manage assignments for children they own.
  - Non-owners receive immediate `403 Forbidden` / `404 Not Found` responses.

---

## 3. Technical Architecture & Data Flow

```
+-------------------------------------------------------------------------+
|                            PRESENTATION TIER                            |
|  - Specialist Clinical Dashboard (`#/dashboard` when role == SPECIALIST)|
|    * KPI scorecards (Total Students, Critical Alerts, Activity Logs)    |
|    * Caseload Student Cards with direct clinical actions                |
|    * Real-time Behavioral Incident Alert Feed (Severity 4-5)            |
|  - Specialists Directory Modal & Care Team Link Modal (Parent Hub)      |
|  - Dynamic Navigation & Role-Aware Sidebar/Topbar in `router.js`        |
+-----------------------------------+-------------------------------------+
                                    | REST API Calls (Bearer JWT)
                                    v
+-------------------------------------------------------------------------+
|                            APPLICATION TIER                             |
|  Endpoints:                                                             |
|    - GET    /api/v1/specialist/dashboard/                               |
|    - GET    /api/v1/specialist/directory/                               |
|    - GET    /api/v1/specialist/assignments/                             |
|    - POST   /api/v1/specialist/assignments/                             |
|    - PATCH  /api/v1/specialist/assignments/{id}/approve/                |
|    - DELETE /api/v1/specialist/assignments/{id}/                         |
|                                                                         |
|  Service Layer:                                                         |
|    - SpecialistService (Caseload KPIs, alert aggregation, roster)       |
|    - ChildService & AnalyticsService (Multi-child scoping)              |
|                                                                         |
|  Security & Anti-IDOR Enforcement:                                      |
|    - Specialist: SpecialistProfile + approved Assignment validation     |
|    - Parent: child.parent_id == request.user.id                         |
+-----------------------------------+-------------------------------------+
                                    | ORM (Django Models)
                                    v
+-------------------------------------------------------------------------+
|                                DATA TIER                                |
|  - core_user (role='SPECIALIST' or 'PARENT')                            |
|  - core_specialistprofile (1:1 with core_user)                          |
|  - core_specialistchildassignment (M:N Specialist <-> Child)            |
|  - core_child, core_activitylog, core_behaviorlog, core_report          |
+-------------------------------------------------------------------------+
```

---

## 4. API Endpoints Specification

| Method | Endpoint | Authorization | Description |
|---|---|---|---|
| `GET` | `/api/v1/specialist/dashboard/` | Specialist Only | Returns full clinical cockpit (KPIs, caseload roster, alert feed, recent completions). |
| `GET` | `/api/v1/specialist/directory/` | Authenticated | Lists verified specialists with licenses and specialties for parent browsing. |
| `GET` | `/api/v1/specialist/assignments/` | Parent / Specialist / Admin | Lists assignments filtered by `child_id` (for parents) or current user (for specialists). |
| `POST` | `/api/v1/specialist/assignments/` | Parent / Specialist | Requests or creates a specialist-child link. Auto-approved if parent initiates. |
| `PATCH` | `/api/v1/specialist/assignments/{id}/approve/` | Parent / Admin | Parent approves or rejects a pending specialist link request. |
| `DELETE` | `/api/v1/specialist/assignments/{id}/` | Parent / Specialist / Admin | Revokes or deletes an assignment link. |

---

## 5. UI Components Delivered

1. **`specialistDashboardComponent.js`:**
   - Doctor/therapist profile summary header with clinical license and specialty badges.
   - 4 KPI cards: Active Caseload, Critical Alerts, Activity Logs Completed, Pending Approvals.
   - Comprehensive Caseload Roster with child avatar, ASD level, sensory flags, parent contact info, and direct action buttons (Assign Activity, View Analytics, Reports).
   - High-Priority Behavior Alerts Feed showing intensity badges, antecedent triggers, and calming methods.
   - Recent Activity Completion Feed with scores and execution timestamps.
2. **`specialistLinkModal.js`:**
   - Care Team modal accessible directly from child profile hub.
   - Displays currently authorized specialists with license and affiliation.
   - One-click parent approval/rejection for pending requests.
   - Directory selector to link new verified specialists.
3. **`router.js` Role-Aware View Switching:**
   - Detects `api.getRole() === 'SPECIALIST'` and routes `#/dashboard` to the clinical cockpit.
   - Customizes sidebar navigation ("Caseload Cockpit", "Caseload Students") and topbar greetings ("Hello, Dr. ...").
   - Updates 16-Week Roadmap displaying Week 13 as **Completed**.

---

## 6. Automated Testing & Verification Evidence

All 8 specialist clinical tests in `api.tests.SpecialistDashboardModuleTests` passed successfully:
- `test_specialist_dashboard_view_success`: Validates KPI calculations, student roster, alerts, and recent completions.
- `test_specialist_dashboard_denied_for_parent`: Confirms parents receive `403 Forbidden` on specialist clinical dashboard.
- `test_specialists_directory_view`: Verifies listing of verified specialists with profile data.
- `test_parent_create_assignment_auto_approved`: Validates parent-initiated link is automatically `is_approved=True`.
- `test_specialist_create_assignment_pending_approval`: Confirms specialist-initiated link starts with `is_approved=False`.
- `test_parent_approve_pending_assignment`: Verifies parent can approve pending specialist request.
- `test_specialist_assignment_idor_prevention`: Ensures parents cannot approve/reject links for other parents' children.
- `test_delete_specialist_assignment`: Verifies clean removal/revocation of assignment links.

The complete automated test suite across `core` and `api` passes with **zero regressions**.
