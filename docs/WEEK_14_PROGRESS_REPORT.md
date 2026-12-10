# Week 14 — Community Forum & Peer Support Center Progress Report
**Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)**  
*Date: November 2026 | Milestone: Week 14 Completed*

---

## 1. Executive Summary & Purpose

During **Week 14**, the **Community Forum & Peer Support Center** was designed, developed, secured, and integrated into the Social Assistant Platform.

### Core Objectives Delivered:
1. **Empathetic Peer & Specialist Collaboration:**
   - A dedicated discussion space connecting parents of children with ASD with certified behavioral therapists, speech pathologists, and special education teachers.
   - Parents can share real-world sensory routines, ask questions regarding de-escalation or IEP transitions, and receive both peer encouragement and professional clinical advice.
2. **Clinical Highlighting for Specialist Answers:**
   - When a specialist (Doctor/Therapist) replies to a discussion thread, their response is automatically badged and visually framed with a distinct verified badge:  
     `🩺 Specialist • Verified Clinical Insight`.
3. **Category Taxonomy & Multi-Field Search:**
   - Discussions categorized by key developmental domains:
     - *Sensory Regulation / تنظيم الحواس*
     - *Daily Routines / الروتين اليومي*
     - *Communication & Speech / التواصل والتخاطب*
     - *School & Learning / التعليم والدمج*
     - *Behavioral Strategies / السلوكيات الإيجابية*
     - *General Support & Experiences / تجارب ودعم*
   - Instant search bar filtering threads across titles, content, and categories.
4. **Strict Ownership & Anti-IDOR Authorization:**
   - Authors (parents or specialists) can edit or delete their own posts and replies.
   - Cross-user tampering or deletion attempts are strictly forbidden (`403 Forbidden`).
   - Administrators can review, flag, approve, or delete flagged content for safety.

---

## 2. Relational Database Schema & Defense Compliance

In accordance with academic graduation project requirements:
- **No Duplicate Tables:** All authors link to `core_user` via foreign keys; no separate user or doctor forum tables.
- **Relational Integrity (3NF):**
  - `core_communitypost`: `id`, `author_id (FK -> core_user)`, `category`, `title`, `content`, `moderation_status`, `created_at`, `updated_at`.
  - `core_communitycomment`: `id`, `post_id (FK -> core_communitypost)`, `author_id (FK -> core_user)`, `content`, `created_at`.
- **Single-Record Demonstration Compliance:**
  - Evaluators' requirement (*"ون ريكورد لكل طاولة سطر واحد"*) preserved in `seed_data.py`: exactly 1 post by the father (أحمد المنصور) and 1 comment by the doctor (د. خالد الغامدي) demonstrating parent-specialist collaboration.

---

## 3. Technical Architecture & Data Flow

```
+-------------------------------------------------------------------------+
|                            PRESENTATION TIER                            |
|  - Community Forum Hub (`#/community`)                                  |
|    * Category filter pills with live post counts                        |
|    * Keyword search bar                                                 |
|    * Interactive thread viewer with comments stream                     |
|    * Modal for creating / editing discussions                           |
|  - Topbar & Sidebar Integration (`router.js` & `index.html`)            |
+-----------------------------------+-------------------------------------+
                                    | REST API Calls (Bearer JWT)
                                    v
+-------------------------------------------------------------------------+
|                            APPLICATION TIER                             |
|  Endpoints:                                                             |
|    - GET    /api/v1/community/posts/?category={c}&search={q}            |
|    - POST   /api/v1/community/posts/                                    |
|    - GET    /api/v1/community/posts/{id}/                               |
|    - PUT    /api/v1/community/posts/{id}/                               |
|    - DELETE /api/v1/community/posts/{id}/                               |
|    - GET    /api/v1/community/posts/{id}/comments/                      |
|    - POST   /api/v1/community/posts/{id}/comments/                      |
|    - DELETE /api/v1/community/comments/{id}/                            |
|    - GET    /api/v1/community/categories/                               |
|    - PATCH  /api/v1/community/posts/{id}/moderate/                      |
|                                                                         |
|  Service Layer:                                                         |
|    - CommunityService (Post retrieval, moderation, comment threading)   |
|                                                                         |
|  Security & Ownership Enforcement:                                      |
|    - Post edit/delete: post.author_id == request.user.id or Admin       |
|    - Comment delete: comment.author_id == request.user.id or Admin      |
+-----------------------------------+-------------------------------------+
                                    | ORM (Django Models)
                                    v
+-------------------------------------------------------------------------+
|                                DATA TIER                                |
|  - core_communitypost (Discussion threads)                              |
|  - core_communitycomment (Thread replies)                               |
|  - core_user (Parents, Specialists, Administrators)                     |
+-------------------------------------------------------------------------+
```

---

## 4. API Endpoints Specification

| Method | Endpoint | Authorization | Description |
|---|---|---|---|
| `GET` | `/api/v1/community/posts/` | Authenticated | Lists approved posts with optional `category` and `search` query filters. |
| `POST` | `/api/v1/community/posts/` | Authenticated | Creates a new discussion thread. |
| `GET` | `/api/v1/community/posts/{id}/` | Authenticated | Retrieves detailed post with all nested comments and author roles. |
| `PUT` | `/api/v1/community/posts/{id}/` | Author / Admin | Updates discussion title, category, or content. |
| `DELETE` | `/api/v1/community/posts/{id}/` | Author / Admin | Deletes discussion thread and cascaded comments. |
| `GET` | `/api/v1/community/posts/{id}/comments/` | Authenticated | Lists all replies on a post. |
| `POST` | `/api/v1/community/posts/{id}/comments/` | Authenticated | Adds a reply to a discussion thread. |
| `DELETE` | `/api/v1/community/comments/{id}/` | Author / Admin | Deletes a comment. |
| `GET` | `/api/v1/community/categories/` | Public / Auth | Returns all forum categories with post counts. |
| `PATCH` | `/api/v1/community/posts/{id}/moderate/` | Specialist / Admin | Updates moderation status (`APPROVED`, `FLAGGED`, `REJECTED`). |

---

## 5. UI Components Delivered

1. **`communityComponent.js`:**
   - Forum header with descriptive ASD support subtitle and "Start Discussion" trigger.
   - Category filter tabs with live counter badges.
   - Search bar with instant keyword filtering.
   - Discussion post cards with author avatar, role pill, time, and reply count.
   - Interactive Thread Modal displaying the full post narrative, chronological comment feed, and reply submission box.
   - Distinct verified clinical badge for doctor/specialist responses.
2. **`router.js` Integration:**
   - Added `/community` route and updated `protectedRoutes`.
   - Activated Community link in sidebar navigation.
   - Updated 16-Week Roadmap marking Week 14 as **Completed**.
3. **`index.html`:**
   - Added Community link in the main navigation bar.

---

## 6. Automated Testing & Verification Evidence

All 13 tests in `api.tests.CommunityForumModuleTests` pass successfully:
- `test_list_community_posts_success`: Confirms approved posts list with metadata and reply counts.
- `test_filter_posts_by_category`: Validates filtering discussions by developmental category.
- `test_search_posts_by_keyword`: Validates title and content substring searching.
- `test_parent_create_post_success`: Validates parent creating and publishing a discussion.
- `test_create_post_validation_error`: Ensures short titles or empty content are rejected (400 Bad Request).
- `test_retrieve_post_detail_with_comments`: Validates thread retrieval with nested comments.
- `test_add_comment_to_post`: Confirms specialists and parents can reply to discussions.
- `test_author_can_edit_own_post`: Validates owner can update their own post.
- `test_unauthorized_user_cannot_edit_other_post`: Confirms anti-IDOR protection (403 Forbidden).
- `test_author_can_delete_own_post`: Validates owner can delete their post.
- `test_unauthorized_user_cannot_delete_other_post`: Confirms anti-IDOR protection on deletion (403 Forbidden).
- `test_admin_can_moderate_post`: Validates administrators can flag or reject posts.
- `test_get_community_categories`: Validates retrieval of category taxonomy and counts.
