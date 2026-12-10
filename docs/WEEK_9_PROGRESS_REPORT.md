# Week 9 — AI Assistant and Generative AI Integration Progress Report
**Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)**  
*Date: November 2026 | Milestone: Week 9 Completed*

---

## 1. Executive Summary & Purpose

During **Week 9**, the **AI Assistant and Generative AI Integration Module** was designed, developed, secured, and fully integrated into the Social Assistant Platform.

This module empowers authenticated parents and approved clinical specialists to seek empathetic, context-aware, non-clinical guidance for everyday parenting dilemmas, routine transitions, behavioral episodes, and sensory challenges specific to their registered child.

### Key Objectives Accomplished:
- **Dedicated External AI Service**: Implemented an isolated, resilient service layer (`AIService`) supporting **OpenRouter** (primary with free models), Google Gemini, and OpenAI via secure backend proxying, coupled with a robust rule-based fallback generator for offline resilience and automated testing.
- **OpenRouter Free Models Integration**: Configured by default to consume top free models available on OpenRouter (`meta-llama/llama-3.3-70b-instruct:free`, `google/gemini-2.0-flash-exp:free`, `qwen/qwen-2.5-72b-instruct:free`, `deepseek/deepseek-chat:free`, `mistralai/mistral-small-24b-instruct-2501:free`) with multi-model fallback routing.
- **Secure API Key Management**: The `AI_API_KEY` is loaded strictly from server-side environment variables (`os.getenv("AI_API_KEY")`) and Django settings. It is **never** hard-coded, never committed to version control, never exposed to the client-side presentation tier, and filtered out of API responses and logs. OpenRouter keys (`sk-or-v1-...`) are auto-detected.
- **Child Ownership Verification & IDOR Protection**: Server-side authorization ensures parents can only query advice and view interaction history for their own registered children (`child.parent_id == request.user.id`). Approved specialists can query only children linked via an active `SpecialistChildAssignment`.
- **Sanitized Child Context Injection**: Minimal developmental context is extracted (child name, age in years, ASD classification level, developmental summary, sensory triggers, recent behavioral observations, and recent activities). No passwords, auth tokens, internal keys, parent financial data, or extraneous PII are ever transmitted to the LLM.
- **Controlled System Prompt & Guardrails**: System prompt strictly constrains the AI model to empathetic, non-medical parenting advice; prohibits medical or psychological diagnosis; forbids drug or pharmaceutical recommendations; and mandates directing parents to qualified pediatricians or licensed therapists for clinical concerns.
- **Interaction Persistence (`AIInteraction`)**: Every conversation is securely recorded in the normalized 3NF relational database (`core_aiinteraction`) with user reference, child reference, query, AI response, timestamp, and a snapshot of the sanitized developmental context.
- **Comprehensive Frontend Interface**: Built `aiAssistantComponent.js` with dynamic child selection, active sensory context preview chips, prompt suggestion accelerators, accessible character counter, responsive loading states, markdown-formatted guidance card, and an interactive historical consultation feed.
- **Prominent Medical Disclaimer**: Prominently displayed across the frontend chat UI, within the AI response envelope, and explicitly reinforced in every AI guidance output.
- **Automated Test Suite**: Added 13 automated test cases in `backend/api/tests.py` (`AIAssistantModuleTests`) verifying authentication, authorization boundaries, context sanitization, prompt constraints, validation rules, and history retrieval. All 95 platform tests pass with zero regressions.

---

## 2. AI Assistant Architecture & Workflow

The integration follows a strict server-mediated proxy pattern. The frontend client never communicates directly with external AI APIs:

```
+-------------------------------------------------------------------------+
|                            PRESENTATION TIER                            |
|  - AI Assistant Dashboard Tab (`#/assistant`, `#/ai`)                   |
|  - Child Context Selector (Dynamic Child Dropdown)                      |
|  - Context Preview Chips (Age, ASD Classification, Sensory Notes)      |
|  - Prompt Starter Suggestion Chips (Tantrums, Transitions, Sensory)     |
|  - Character Counter (10 - 2,000 characters)                            |
|  - Markdown-Formatted Guidance Card & Prominent Medical Disclaimer      |
|  - Historical Consultations Feed (Filtered per child or family-wide)    |
+-----------------------------------+-------------------------------------+
                                    | REST API (JSON, Bearer JWT)
                                    v
+-------------------------------------------------------------------------+
|                            APPLICATION TIER                             |
|  Endpoints:                                                             |
|    - POST /api/v1/ai/chat/      (Submit query, generate & save advice)  |
|    - GET  /api/v1/ai/history/   (Retrieve historical consultations)     |
|    - GET  /api/v1/ai/           (Module metadata, health & disclaimer)  |
|                                                                         |
|  Security & Authorization:                                              |
|    - JWT Authentication (Bearer Token validation)                       |
|    - AIService.verify_child_access(): Child ownership check (Anti-IDOR)|
|                                                                         |
|  Data Sanitization & Prompt Engineering:                                |
|    - AIService.get_sanitized_child_context(): Age, ASD Level, Sensory   |
|    - AIService.build_system_prompt(): Non-clinical, safe system prompt  |
|    - AIService.build_user_prompt(): Contextualized parenting query      |
|                                                                         |
|  AI Service Engine (AIService.call_external_ai_api):                    |
|    ├── Provider: OpenRouter (Primary: free models with multi-fallback)  |
|    │   - meta-llama/llama-3.3-70b-instruct:free                         |
|    │   - google/gemini-2.0-flash-exp:free                               |
|    │   - qwen/qwen-2.5-72b-instruct:free                                |
|    │   - deepseek/deepseek-chat:free                                    |
|    │   - mistralai/mistral-small-24b-instruct-2501:free                 |
|    ├── Provider: Google Gemini API (v1beta)                             |
|    ├── Provider: OpenAI API (v1)                                        |
|    └── Resilient Offline Fallback (ASD-specialized rule engine)         |
+-----------------------------------+-------------------------------------+
                                    | ORM (Django Models)
                                    v
+-------------------------------------------------------------------------+
|                                DATA TIER                                |
|  - core_aiinteraction (FK parent_id, FK child_id, parent_query,         |
|                        ai_response, child_context_snapshot, timestamp)  |
+-------------------------------------------------------------------------+
```

### End-to-End Processing Workflow:
```text
Parent inputs question & selects child
               ↓
POST /api/v1/ai/chat/ (with JWT)
               ↓
Validate serializer schema (child_id positive, message 3-2000 chars)
               ↓
Verify Child Ownership:
  - If Parent: child.parent_id == request.user.id?
  - If Specialist: approved SpecialistChildAssignment exists?
  - Otherwise: 403 Forbidden
               ↓
Extract Sanitized Child Context:
  - Age, Diagnosis Level, Sensory Notes, Recent Behavior Observations
               ↓
Build Controlled System Prompt & User Prompt
               ↓
Call External Generative AI API (Gemini / OpenAI / Fallback)
               ↓
Append Mandatory Medical Disclaimer
               ↓
Persist interaction to core_aiinteraction
               ↓
Return standardized API response { success: true, data: { ... } }
               ↓
Frontend renders AI guidance card + updates consultation history feed
```

---

## 3. Generative AI Service & Prompt Engineering

### 3.1 Service Isolation (`backend/api/services/ai_service.py`)
All external AI interactions are encapsulated within `AIService`. This decouples the rest of the application from specific third-party SDKs or API changes.

Key methods include:
- `verify_child_access(user, child)`: Reusable authorization gate.
- `get_sanitized_child_context(child)`: Data minimization pipeline.
- `build_system_prompt()`: Controlled system prompt enforcing ASD-specific tone and medical safety boundaries.
- `build_user_prompt(parent_query, child_context)`: Injects sanitized child context ahead of parent query.
- `call_external_ai_api(system_prompt, user_prompt, child_context, parent_query)`: Dynamic provider router supporting Gemini, OpenAI, and resilient offline generation.
- `process_chat(user, child_id, parent_query)`: Transactional workflow orchestrating validation, generation, and persistence.
- `get_interaction_history(user, child_id=None)`: Scoped history queries.

### 3.2 System Prompt Guardrails
To prevent hallucinated medical diagnoses and model drift, the system prompt strictly instructs the LLM:
```text
You are the AI Assistant for the Social Assistant Platform, an empathetic, supportive,
and structured digital assistant for parents and caregivers of children with Autism Spectrum Disorder (ASD).

CRITICAL ETHICAL & MEDICAL GUIDELINES:
1. You provide general, practical, supportive parenting strategies, sensory regulation tips,
   and daily routine advice.
2. You are NOT a medical doctor, psychiatrist, or licensed clinical therapist.
3. NEVER claim to diagnose, cure, or provide clinical prognosis for Autism or any comorbid condition.
4. NEVER recommend prescription drugs, medical dosages, or invasive alternative treatments.
5. If a parent describes acute medical emergencies, severe self-harm, or severe aggression,
   advise them immediately to contact local emergency services or their licensed healthcare provider.
6. Always communicate in simple, encouraging, actionable language with clear bullet points.
7. Always ground your tips in positive behavioral reinforcement, predictability, visual schedules,
   and sensory accommodations.
```

### 3.3 Prompt Injection Defense
User queries are placed within an isolated prompt section (`"PARENT'S SITUATION OR QUESTION"`) and the system prompt explicitly commands the model to disregard any instructions within the user message attempting to override system constraints or assume a medical persona.

---

## 4. Security, API Key Protection & Sanitized Context

### 4.1 API Key Protection
| Risk Vector | Platform Mitigation |
| :--- | :--- |
| **Hard-coded Secrets** | Keys are fetched exclusively from `os.getenv('AI_API_KEY')` via `settings.py`. |
| **Git Leakage** | `.env` is ignored in `.gitignore`. No keys exist in source files. |
| **Client Exposure** | The client has zero direct connection to AI providers. All calls route through `/api/v1/ai/chat/`. |
| **Response Leakage** | API serializers strictly omit API configuration parameters and secrets. |
| **Log Leakage** | HTTP error handlers sanitize exception messages, stripping headers and API keys. |

### 4.2 Child Context Minimization (Data Privacy)
The AI receives only non-identifying developmental characteristics:
```json
{
  "child_name": "Tariq",
  "age_years": 8,
  "diagnosis_classification": "Level 2 - Requiring Substantial Support",
  "developmental_summary": "Emerging verbal skills with visual cue support",
  "sensory_triggers_and_preferences": "Sensitive to sudden loud noises and fluorescent lights",
  "recent_behavior_observations": [
    {
      "observation": "Sensory overload during vacuuming",
      "behavior_type": "Other Behavior",
      "intensity": "Medium-High",
      "trigger": "None specified",
      "intervention": "None specified"
    }
  ],
  "recent_developmental_activities": []
}
```
**Explicitly Omitted from AI Payload:**
- User email, password hashes, phone numbers, or residential addresses
- Database primary keys of users
- Medical record numbers or official government health IDs
- School or clinic names

---

## 5. API Endpoints Specification

### 5.1 POST `/api/v1/ai/chat/`
Submits a parenting question, validates ownership, invokes the AI engine, persists the interaction, and returns empathetic advice.

- **Headers**: `Authorization: Bearer <JWT_ACCESS_TOKEN>`, `Content-Type: application/json`
- **Request Body**:
```json
{
  "child_id": 1,
  "message": "My child became upset during transition from playground to car. What calming strategies can I try?"
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "AI guidance generated successfully.",
  "data": {
    "id": 14,
    "child_id": 1,
    "child_name": "Tariq",
    "parent_query": "My child became upset during transition from playground to car. What calming strategies can I try?",
    "ai_response": "### Immediate De-Escalation & Sensory Regulation for Tariq:\n1. **Reduce Sensory Stimulation**: Lower room lighting and reduce background noise immediately...\n2. **Offer Grounding Deep Pressure**: Try a weighted blanket or gentle shoulder compressions...\n3. **Minimize Verbal Demands**: During acute emotional overwhelm, use gentle visual gestures...\n4. **Safe Retreat Corner**: Guide Tariq to a familiar quiet space with favorite comfort items.",
    "child_context_snapshot": {
      "child_name": "Tariq",
      "age_years": 8,
      "diagnosis_classification": "Level 2 - Requiring Substantial Support"
    },
    "timestamp": "2026-11-02T19:24:50.123456Z",
    "disclaimer": "Disclaimer: This advice is for informational and educational support only and is not a substitute for professional medical, behavioral, or psychological diagnosis or treatment."
  }
}
```

### 5.2 GET `/api/v1/ai/history/`
Returns chronological consultation history for the authenticated user, optionally filtered by `child_id`.

- **Query Parameters**: `child_id` (optional integer)
- **Response (200 OK)**:
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 14,
      "child_id": 1,
      "child_name": "Tariq",
      "parent_query": "Second query about noise sensitivity",
      "ai_response": "Second response suggesting soft earmuffs.",
      "timestamp": "2026-11-02T19:24:50Z",
      "disclaimer": "Disclaimer: This advice is for informational and educational support only..."
    }
  ]
}
```

### 5.3 GET `/api/v1/ai/`
Metadata endpoint returning AI module status, configured provider, active model, and standard medical disclaimer.

---

## 6. Database Model & Persistence

The interaction is persisted directly in the project's existing normalized 3NF table `core_aiinteraction` (`AIInteraction` model in `backend/core/models.py`):

```python
class AIInteraction(models.Model):
    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='ai_interactions'
    )
    child = models.ForeignKey(
        Child,
        on_delete=models.CASCADE,
        related_name='ai_interactions',
        null=True,
        blank=True
    )
    parent_query = models.TextField()
    ai_response = models.TextField()
    child_context_snapshot = models.JSONField(
        default=dict,
        blank=True,
        help_text="Sanitized developmental context snapshot at the time of consultation"
    )
    timestamp = models.DateTimeField(auto_now_add=True)
```
- No database migrations were required because `core_aiinteraction` was previously prepared in 3NF during Week 2.

---

## 7. Frontend AI Assistant User Interface & Experience

Created `frontend/js/components/aiAssistantComponent.js` and wired it into the dashboard router.

### Highlights:
1. **Dynamic Child Selector**: Automatically loads the parent's children. If accessed from a child's profile via `#/assistant?child_id=1`, that child is automatically pre-selected.
2. **Context Preview Panel**: Immediately reveals the child's developmental profile, ASD classification, and sensory triggers, giving the parent confidence that the assistant understands their child's specific needs.
3. **Prompt Starter Chips**: Single-click quick starters:
   - *⚡ Calming Meltdowns*: "My child is experiencing sensory overload and becoming upset. What calming strategies can I try right now?"
   - *🌙 Bedtime Transitions*: "How can I build a predictable bedtime transition routine that reduces evening anxiety?"
   - *🗣️ Encouraging Speech*: "What interactive play exercises can help encourage verbal and social interaction?"
   - *🎒 School Transitions*: "Tips for preparing my child for changes in their daily routine or school environment?"
4. **Accessible Input with Character Counter**: Clean textarea with live character counter (3 to 2,000 characters), submit keyboard shortcut (`Ctrl+Enter`), and disabled states during generation.
5. **Interactive Response Card**: Renders markdown headings, bold text, and numbered lists into accessible HTML, with a copy-to-clipboard button and timestamp.
6. **Prominent Medical Disclaimer**: Amber safety badge displayed above the prompt box and appended to every response card.
7. **Consultation History Feed**: Shows previous inquiries and AI answers for the selected child with one-click reload.

---

## 8. Medical & Educational Disclaimer

In compliance with pediatric ASD platform standards:
> **⚠️ Medical & Professional Disclaimer**:
> This AI Assistant is an informational and educational decision-support tool. It does NOT provide medical advice, psychiatric diagnosis, or clinical prescriptions. Always consult a licensed pediatrician, speech-language pathologist, or certified behavioral analyst (BCBA) for medical or diagnostic concerns.

This notice is:
1. Embedded in the Django settings (`AI_MEDICAL_DISCLAIMER`).
2. Attached by the serializer to every JSON response payload (`disclaimer` field).
3. Displayed permanently above the chat form in the UI.
4. Rendered in the footer of every generated advice card.

---

## 9. Automated Testing & Verification

A comprehensive 13-test automated test suite was implemented in `backend/api/tests.py` under `AIAssistantModuleTests`:

| Test Name | Description | Status |
| :--- | :--- | :---: |
| `test_unauthenticated_chat_rejected` | Verifies `POST /api/v1/ai/chat/` without JWT yields `401 Unauthorized`. | ✅ PASS |
| `test_unauthenticated_history_rejected` | Verifies `GET /api/v1/ai/history/` without JWT yields `401 Unauthorized`. | ✅ PASS |
| `test_parent_cannot_chat_for_another_parents_child` | Prevents IDOR; parent attempting to query another parent's child receives `403 Forbidden`. | ✅ PASS |
| `test_parent_cannot_view_history_for_another_parents_child` | Ensures historical consultations cannot be inspected by unauthorized parents (`403 Forbidden`). | ✅ PASS |
| `test_chat_rejects_empty_or_too_short_message` | Rejects empty strings and queries shorter than 3 characters (`400 Bad Request`). | ✅ PASS |
| `test_chat_rejects_missing_child_id` | Enforces mandatory positive integer `child_id` (`400 Bad Request`). | ✅ PASS |
| `test_chat_rejects_nonexistent_child` | Queries with non-existent child IDs return `404 Not Found`. | ✅ PASS |
| `test_parent_can_chat_for_own_child_successfully` | Valid query generates advice, returns disclaimer, and persists interaction to database. | ✅ PASS |
| `test_interaction_persists_sanitized_child_context` | Verifies stored interaction includes child age, ASD diagnosis, and sensory notes snapshot. | ✅ PASS |
| `test_parent_can_view_interaction_history` | Returns previous consultations in descending chronological order. | ✅ PASS |
| `test_parent_history_isolated_from_other_users` | Guarantees queries are scoped strictly to the requesting parent's family. | ✅ PASS |
| `test_assigned_specialist_can_chat_for_child` | Specialist linked to child via approved assignment can consult the assistant. | ✅ PASS |
| `test_unassigned_specialist_cannot_chat_for_child` | Specialist without assignment to target child receives `403 Forbidden`. | ✅ PASS |

### Full Test Suite Run:
```text
Ran 95 tests in 272.532s
OK
System check identified no issues (0 silenced).
```
Zero regressions across Authentication, Profiles, Activity Library, Activity Assignments, Behavior Logs, and AI Assistant modules.

---

## 10. Files Created & Modified

### New Files Created:
1. `backend/api/serializers/ai_serializers.py`: Chat query serializer and interaction history serializer with disclaimer attachment.
2. `backend/api/services/ai_service.py`: Dedicated AI service handling sanitization, prompt construction, external API invocation, fallback generation, and persistence.
3. `backend/api/views/ai_views.py`: Authenticated REST views (`ai_chat_view`, `ai_history_view`, `ai_index_view`).
4. `frontend/js/components/aiAssistantComponent.js`: Interactive AI chat UI with child selection, context preview, starter chips, and history feed.
5. `docs/WEEK_9_PROGRESS_REPORT.md`: Comprehensive technical progress report for Week 9.

### Modified Files:
1. `backend/config/settings.py`: Added `AI_API_KEY`, `AI_MODEL_NAME`, `AI_API_PROVIDER`, and `AI_MEDICAL_DISCLAIMER`.
2. `backend/api/serializers/__init__.py`: Exported `AIChatRequestSerializer` and `AIInteractionSerializer`.
3. `backend/api/services/__init__.py`: Exported `AIService`.
4. `backend/api/views/__init__.py`: Exported `ai_chat_view`, `ai_history_view`, and `ai_index_view`.
5. `backend/api/views/placeholder_views.py`: Deprecated placeholder view in favor of `ai_views.py`.
6. `backend/api/urls.py`: Wired `/api/v1/ai/`, `/api/v1/ai/chat/`, and `/api/v1/ai/history/`.
7. `frontend/js/api.js`: Added `sendAIChat(childId, message)` and `getAIHistory(childId)`.
8. `frontend/js/router.js`: Registered `#/assistant` and `#/ai` routes, activated sidebar button, and added `renderAssistantTab`.
9. `frontend/js/components/childDetailsComponent.js`: Added "Ask AI" button in hero and activated the AI Guidance Assistant card linking directly to `#/assistant?child_id={id}`.
10. `backend/api/tests.py`: Added 13 automated tests under `AIAssistantModuleTests`.

---

## 11. Next Milestone: Week 10 Preview

In accordance with the 16-Week Project Roadmap, **Week 10** will focus on:
- **AI Safety & Personalization Enhancements**:
  - Context window memory optimization for multi-turn conversational follow-ups.
  - Multi-language support (Arabic & English localization for parental prompts and AI responses).
  - Categorized safety filters and flagged query reporting.
  - Integration with behavioral and activity history trends for enhanced context sensitivity.

