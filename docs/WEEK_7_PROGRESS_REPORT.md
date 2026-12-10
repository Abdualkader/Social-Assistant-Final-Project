# Week 7 — Activity Assignment and Completion Progress Report
**Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)**
*Date: October 2026 | Milestone: Week 7 Completed*

---

## 1. Executive Summary & Purpose
During **Week 7**, the **Activity Assignment and Completion** module was fully implemented, establishing the core developmental bridge connecting children with curated learning activities and recording completion histories.

This week focused strictly on:
- Allowing authorized parents and specialists to assign activities to registered children.
- Tracking assignment and completion statuses in the relational `ActivityLog` entity.
- Recording validated completion scores (0 to 100%) and developmental observation notes.
- Enforcing strict parent authorization and anti-IDOR security checks (`child.parent_id == authenticated_user.id`).
- Displaying an interactive **Child Activities** list and history view on the child profile with real-time stats and filters (`All`, `Pending`, `Completed`).
- Providing an intuitive user workflow to complete activities, assign new ones from the Child Profile or Activity Library, and adjust scores.
- Preserving strict scope isolation: **No behavior logging, AI assistant, progress calculations, or reports** were implemented (reserved for Weeks 8–12).

---

## 2. Activity Assignment Workflow

The activity assignment workflow follows a verified, multi-step sequence designed for parents and clinical specialists:

```text
Parent / Specialist
       ↓
Select Child Profile
       ↓
Click "+ Assign Activity"
       ↓
Select Activity from Catalog (with category/difficulty preview)
       ↓
Add Optional Notes / Pacing Goals
       ↓
Confirm Assignment
       ↓
Backend Verifies Parent Ownership (child.parent_id == user.id)
       ↓
ActivityLog Record Created (status='ASSIGNED', completion_status=False)
       ↓
Child Activity List & Dashboard Widget Automatically Updated
```

Additionally, from the **Activity Library Details** page:
```text
Activity Library Details
       ↓
Click "🎯 Assign to Child"
       ↓
Select Child from Registered Children Dropdown
       ↓
Add Guidance Notes
       ↓
Confirm & Redirect to Child Profile
```

---

## 3. Activity Log Data Model

The `ActivityLog` model in `core/models.py` adheres to Third Normal Form (3NF) and the Doctors' Database Requirements:

```python
class ActivityLog(models.Model):
    class AssignmentStatus(models.TextChoices):
        ASSIGNED = 'ASSIGNED', _('Assigned')
        IN_PROGRESS = 'IN_PROGRESS', _('In Progress')
        COMPLETED = 'COMPLETED', _('Completed')
        SKIPPED = 'SKIPPED', _('Skipped')

    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='activity_logs')
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE, related_name='activity_logs')
    assigned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_activities')
    assignment_status = models.CharField(max_length=20, choices=AssignmentStatus.choices, default=AssignmentStatus.ASSIGNED)
    completion_status = models.BooleanField(default=False)
    score = models.PositiveSmallIntegerField(null=True, blank=True, validators=[MinValueValidator(0), MaxValueValidator(100)])
    notes = models.TextField(blank=True, default='')
    assigned_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
```

### Default Field Values upon Creation:
- `assignment_status`: `'ASSIGNED'`
- `completion_status`: `False`
- `score`: `null` (None)
- `completed_at`: `null` (None)
- `assigned_at`: Current server timestamp (UTC)

---

## 4. Parent Authorization & Security

Security and child privacy are strictly enforced at the service and view layer:
1. **Ownership Verification**:
   The backend never trusts an arbitrary `child_id` passed in the request body or URL.
   ```python
   if user.role == User.Role.PARENT:
       if child.parent_id != user.id:
           raise PermissionDenied("You do not have permission to access or assign activities to this child.")
   ```
2. **Specialist RBAC**:
   Specialists can only assign or complete activities for children who have an active and approved `SpecialistChildAssignment`.
3. **Anti-IDOR Protection**:
   Attempting to retrieve or modify an `ActivityLog` belonging to another user's child immediately returns `403 Forbidden` with an informative error envelope.
4. **Score & Status Validation**:
   - `score` is strictly validated to be an integer between `0` and `100`. Values `< 0` or `> 100` return `400 Bad Request`.
   - `assignment_status` must match one of the predefined model choices (`ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `SKIPPED`).
5. **Data Integrity**:
   - Non-existent child IDs return `404 Not Found` or `400 Bad Request`.
   - Non-existent activity IDs return `404 Not Found` or `400 Bad Request`.

---

## 5. Backend API Endpoints

All endpoints are standardized under `/api/v1/` and enforce stateless JWT Bearer token authentication.

| Method | Endpoint | Access | Description & Parameters |
|---|---|---|---|
| `POST` | `/api/v1/activity-logs/` | `PARENT`, `SPECIALIST`, `ADMIN` | Assigns an activity to a child.<br>Payload: `{ "child_id": 1, "activity_id": 2, "notes": "..." }` |
| `GET` | `/api/v1/activity-logs/` | `PARENT`, `SPECIALIST`, `ADMIN` | Lists activity logs for the authenticated user's children.<br>Params: `child_id`, `activity_id`, `status`, `completed` |
| `GET` | `/api/v1/children/<id>/activities/` | `PARENT`, `SPECIALIST`, `ADMIN` | Lists all assigned activities for a specific child with summary statistics (`total_count`, `completed_count`, `pending_count`).<br>Params: `status`, `completed` |
| `GET` | `/api/v1/activity-logs/<id>/` | `PARENT`, `SPECIALIST`, `ADMIN` | Retrieves details of a specific activity log. Enforces ownership check. |
| `PUT` / `PATCH` | `/api/v1/activity-logs/<id>/` | `PARENT`, `SPECIALIST`, `ADMIN` | Marks an activity as completed or updates score and observation notes.<br>Payload: `{ "score": 85, "notes": "...", "assignment_status": "COMPLETED" }` |
| `DELETE` | `/api/v1/activity-logs/<id>/` | `PARENT`, `SPECIALIST`, `ADMIN` | Deletes/unassigns an activity log. Enforces ownership check. |

*Note: URL patterns support both trailing slash and non-trailing slash routes.*

---

## 6. Frontend Components & User Experience

```text
Child Profile
├── Developmental & Diagnostic Profile
│
├── Child Activities & History (Section 6 & 8)
│     ├── Header with Section Title & "+ Assign Activity" Button
│     ├── Summary Metrics Cards (Total Assigned, Pending/In Progress, Completed, Average Score)
│     ├── Filter Tabs (All Activities, ⏳ Pending, ✅ Completed)
│     └── Activity Log Cards
│           ├── Activity Icon & Title (links to full details)
│           ├── Category Pill & Difficulty Badge
│           ├── Status Badge (⏳ Assigned vs ✅ Completed)
│           ├── Dates (Assigned Date, Completed Date)
│           ├── Score Badge (e.g., Score: 85%)
│           ├── Parent / Specialist Notes Box
│           └── Actions:
│                 ├── "✅ Mark Completed" (opens Completion Modal)
│                 ├── "✏️ Update Score" (if already completed)
│                 └── "👁️ View Details" (opens Activity Library detail)
│
├── Activity Assignment Modal (`activityAssignModal.js`)
│     ├── Child Selector (or pre-filled display)
│     ├── Activity Selector with Live Objective Preview
│     ├── Guidance Notes Textarea
│     └── "Assign Activity" Action
│
└── Activity Completion Modal (`activityCompleteModal.js`)
      ├── Activity Header & Child Name
      ├── Mastery Score Input (0-100%) with Quick Presets (70%, 80%, 90%, 100%)
      ├── Observation Notes & Progress Remarks Textarea
      └── "Save & Mark Completed" Action
```

---

## 7. Automated Testing Results

The comprehensive test suite in `backend/api/tests.py` includes **12 new test cases** dedicated to Week 7:

```text
api.tests.ActivityAssignmentAndCompletionTests:
  [OK] test_parent_can_assign_activity_to_own_child
  [OK] test_parent_cannot_assign_activity_to_other_parents_child (403 Forbidden)
  [OK] test_assign_non_existent_child_fails (400 Bad Request)
  [OK] test_assign_non_existent_activity_fails (400 Bad Request)
  [OK] test_unauthenticated_request_rejected (401 Unauthorized)
  [OK] test_get_child_activities_list_success (200 OK + metadata counts)
  [OK] test_parent_cannot_view_other_parents_child_activities (403 Forbidden)
  [OK] test_filter_child_activities_by_completion_status
  [OK] test_mark_activity_completed_with_score
  [OK] test_invalid_score_rejected (score > 100 returns 400 Bad Request)
  [OK] test_parent_cannot_complete_other_parents_activity_log (403 Forbidden)
  [OK] test_specialist_can_assign_activity_to_assigned_child (201 Created)
```

**Total Project Tests**: **75 tests passed (100% OK, 0 errors, 0 failures)**.

---

## 8. Files Changed

### Backend Files:
1. `backend/api/services/activity_log_service.py` *(New)*: Service layer for assignment, completion, scoring, and authorization checks.
2. `backend/api/serializers/activity_log_serializers.py` *(Updated)*: Added `ActivityAssignmentCreateSerializer` and `ActivityCompletionSerializer` with localized labels.
3. `backend/api/views/activity_log_views.py` *(New)*: REST endpoints for activity assignment, log listing, and completion.
4. `backend/api/urls.py` *(Updated)*: Registered `/api/v1/children/<id>/activities/` and `/api/v1/activity-logs/` routes.
5. `backend/api/tests.py` *(Updated)*: Added `ActivityAssignmentAndCompletionTests` (12 tests) and fixed timezone imports.

### Frontend Files:
1. `frontend/js/api.js` *(Updated)*: Added `getChildActivities`, `getActivityLogs`, `getActivityLog`, `assignActivity`, `completeActivity`, and `deleteActivityLog`.
2. `frontend/js/components/activityAssignModal.js` *(New)*: Modal for assigning activities to children.
3. `frontend/js/components/activityCompleteModal.js` *(New)*: Modal for recording activity completion with score validation (0-100%) and notes.
4. `frontend/js/components/childDetailsComponent.js` *(Updated)*: Added Child Activities section, metric summary cards, filter tabs, activity cards, and completion actions.
5. `frontend/js/components/activityDetailsComponent.js` *(Updated)*: Added "Assign This Activity to Child" button and handler.
6. `frontend/js/router.js` *(Updated)*: Updated Completed Activities counter on dashboard overview and marked Week 7 as Active in 16-Week Roadmap.
7. `frontend/css/components.css` *(Updated)*: Added styling for metric cards, filter tabs, and activity badges.

### Documentation & Database:
1. `docs/WEEK_7_PROGRESS_REPORT.md` *(New)*: This complete progress document.
2. `social_assistant_db.sql` & `backend/social_assistant_db.sql` *(Updated)*: Fresh MySQL database dump.
3. `README.md` *(Updated)*: Updated Week 7 status and test counts.

---

## 9. Next Steps: Week 8 Preview
**Week 8** will implement the **Behavior Logging & Sensory Observations** module:
- Log behavioral incidents (stimming, sensory overload, tantrums, calm states).
- Track intensity scales, triggers, and calming interventions used.
- Connect behavioral observations with child profiles without breaking existing activity workflows.
