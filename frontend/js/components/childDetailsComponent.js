/**
 * Reusable Child Details Component
 * Week 5: Parent & Child Profile Module
 * Central location for child profile information and future module placeholder navigation.
 * Handles loading, 404 not found, 403 unauthorized, and error empty states.
 */

import { api } from '../api.js';

export function renderChildDetailsComponent(container, childId, { onBack, onEdit, onDelete }) {
  container.innerHTML = `
    <div class="loading-placeholder">
      <div class="spinner" aria-hidden="true"></div>
      <p style="font-weight: 600; color: #475569;">Loading child profile details...</p>
    </div>
  `;

  loadChild();

  async function loadChild() {
    try {
      const res = await api.getChild(childId);
      if (res.success && res.data) {
        renderDetails(res.data);
      } else {
        renderError('Unable to load child profile.');
      }
    } catch (err) {
      if (err.status === 404) {
        renderNotFound();
      } else if (err.status === 403) {
        renderForbidden();
      } else {
        renderError(err.message || 'An unexpected error occurred while fetching the child profile.');
      }
    }
  }

  function renderNotFound() {
    container.innerHTML = `
      <div class="empty-state-box">
        <div class="empty-state-icon" aria-hidden="true">🔍</div>
        <h3 class="empty-state-title">Child Profile Not Found</h3>
        <p class="empty-state-text">
          The requested child record (#${childId}) does not exist or may have been deleted.
        </p>
        <button id="btn-back-from-404" class="btn btn-primary">
          ← Return to My Children
        </button>
      </div>
    `;
    container.querySelector('#btn-back-from-404').addEventListener('click', onBack);
  }

  function renderForbidden() {
    container.innerHTML = `
      <div class="empty-state-box" style="border-color: #fca5a5;">
        <div class="empty-state-icon" aria-hidden="true">🛡️</div>
        <h3 class="empty-state-title" style="color: #dc2626;">Access Restricted (403 Forbidden)</h3>
        <p class="empty-state-text">
          You do not have authorization to view this child profile.
          Parents are strictly authorized to view only their own registered children.
        </p>
        <button id="btn-back-from-403" class="btn btn-primary">
          ← Return to My Children
        </button>
      </div>
    `;
    container.querySelector('#btn-back-from-403').addEventListener('click', onBack);
  }

  function renderError(message) {
    container.innerHTML = `
      <div class="empty-state-box" style="border-color: #fecaca;">
        <div class="empty-state-icon" aria-hidden="true">⚠️</div>
        <h3 class="empty-state-title" style="color: #dc2626;">Failed to Load Profile</h3>
        <p class="empty-state-text">${escapeHtml(message)}</p>
        <div style="display: flex; gap: 10px;">
          <button id="btn-retry-child" class="btn btn-primary btn-sm">
            🔄 Retry
          </button>
          <button id="btn-back-from-error" class="btn btn-outline btn-sm">
            ← Back to Children
          </button>
        </div>
      </div>
    `;
    container.querySelector('#btn-retry-child').addEventListener('click', loadChild);
    container.querySelector('#btn-back-from-error').addEventListener('click', onBack);
  }

  function renderDetails(child) {
    const ageDisplay = calculateAge(child.date_of_birth);
    const relationshipDisplay = child.relationship_display || formatRelationship(child.relationship);

    container.innerHTML = `
      <!-- Breadcrumb & Back Navigation -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
        <button id="btn-back-to-children" class="btn btn-outline btn-sm" style="display: inline-flex; align-items: center; gap: 6px;">
          <span>←</span> Back to Children
        </button>
        <div style="font-size: 0.85rem; color: #64748b;">
          Child ID: <code>#${child.id}</code> • Registered on ${formatDate(child.created_at)}
        </div>
      </div>

      <!-- Hero Header Card -->
      <section class="child-details-hero">
        <div class="child-details-hero-left">
          <div class="child-details-avatar" aria-hidden="true">
            ${child.name ? child.name[0].toUpperCase() : '👶'}
          </div>
          <div>
            <h1 style="font-size: 1.85rem; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
              ${escapeHtml(child.name)}
            </h1>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span class="pill-tag pill-relation">
                <span>👥</span> ${relationshipDisplay}
              </span>
              <span style="font-size: 0.9rem; color: #475569; font-weight: 600;">
                ${ageDisplay} (Born ${formatDate(child.date_of_birth)})
              </span>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 10px;">
          <button id="btn-edit-details" class="btn btn-outline">
            ✏️ Edit Profile
          </button>
          <button id="btn-delete-details" class="btn btn-outline" style="color: #dc2626; border-color: #fca5a5;">
            🗑️ Delete Child
          </button>
        </div>
      </section>

      <!-- Profile Information Grid -->
      <section class="card" style="margin-bottom: 2rem;">
        <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 1.25rem; display: flex; align-items: center; gap: 8px;">
          <span>📋</span> Developmental & Diagnostic Profile
        </h2>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
          <div class="profile-field-box">
            <div class="profile-field-title">ASD Diagnostic Classification</div>
            <div class="profile-field-content" style="color: var(--color-primary);">
              ${escapeHtml(child.diagnosis_display || child.diagnosis_info)}
            </div>
            <div style="font-size: 0.8rem; color: #64748b; margin-top: 4px;">
              ${getDiagnosisDescription(child.diagnosis_info)}
            </div>
          </div>

          <div class="profile-field-box">
            <div class="profile-field-title">Parent / Caregiver Link</div>
            <div class="profile-field-content">
              ${escapeHtml(child.parent_name || 'Parent')}
            </div>
            <div style="font-size: 0.8rem; color: #64748b; margin-top: 4px;">
              Contact: ${escapeHtml(child.parent_email || '')}
            </div>
          </div>

          <div class="profile-field-box" style="grid-column: 1 / -1;">
            <div class="profile-field-title">Developmental Level Summary</div>
            <div style="font-size: 0.95rem; color: #1e293b; line-height: 1.6; margin-top: 4px;">
              ${escapeHtml(child.developmental_level || 'No developmental summary entered yet.')}
            </div>
          </div>

          <div class="profile-field-box" style="grid-column: 1 / -1;">
            <div class="profile-field-title">Sensory Triggers & Calming Strategies</div>
            <div style="font-size: 0.95rem; color: #1e293b; line-height: 1.6; margin-top: 4px;">
              ${child.sensory_notes ? escapeHtml(child.sensory_notes) : '<span style="color: #94a3b8; font-style: italic;">No specific sensory triggers or preferences recorded yet.</span>'}
            </div>
          </div>
        </div>
      </section>

      <!-- Central Location for Future Modules (Placeholders per Section 9) -->
      <section>
        <div style="margin-bottom: 1rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
            Child Hub — Upcoming Integrated Modules
          </h2>
          <p style="font-size: 0.9rem; color: #64748b; margin-bottom: 0;">
            This profile serves as the central foundation for activities, behavioral logs, progress metrics, and AI support.
          </p>
        </div>

        <div class="future-modules-grid">
          <div class="future-module-card">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;">🧩</span>
              <span class="future-module-badge">Week 6-7</span>
            </div>
            <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              Developmental Activities
            </h3>
            <p style="font-size: 0.85rem; color: #64748b; line-height: 1.5; margin-bottom: 0;">
              Assign sensory-friendly communication, motor, and cognitive exercises to ${escapeHtml(child.name)}.
            </p>
          </div>

          <div class="future-module-card">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;">📊</span>
              <span class="future-module-badge">Week 8</span>
            </div>
            <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              Behavior Observations
            </h3>
            <p style="font-size: 0.85rem; color: #64748b; line-height: 1.5; margin-bottom: 0;">
              Log emotional triggers, track sensory overstimulation, and record soothing strategies used.
            </p>
          </div>

          <div class="future-module-card">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;">📈</span>
              <span class="future-module-badge">Week 9</span>
            </div>
            <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              Progress Tracking
            </h3>
            <p style="font-size: 0.85rem; color: #64748b; line-height: 1.5; margin-bottom: 0;">
              Aggregated visual analytics displaying activity mastery scores and behavioral patterns over time.
            </p>
          </div>

          <div class="future-module-card">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;">📄</span>
              <span class="future-module-badge">Week 12</span>
            </div>
            <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              Progress Reports
            </h3>
            <p style="font-size: 0.85rem; color: #64748b; line-height: 1.5; margin-bottom: 0;">
              Generate clinical and school progress summaries to share with ${escapeHtml(child.name)}'s educators and therapists.
            </p>
          </div>

          <div class="future-module-card">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;">🤖</span>
              <span class="future-module-badge">Week 10</span>
            </div>
            <h3 style="font-size: 1.05rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              AI Guidance Assistant
            </h3>
            <p style="font-size: 0.85rem; color: #64748b; line-height: 1.5; margin-bottom: 0;">
              Receive empathetic, context-aware tips tailored specifically to ${escapeHtml(child.name)}'s age and sensory needs.
            </p>
          </div>
        </div>
      </section>
    `;

    // Event listeners
    container.querySelector('#btn-back-to-children').addEventListener('click', onBack);

    container.querySelector('#btn-edit-details').addEventListener('click', () => {
      if (onEdit) onEdit(child, (updatedChild) => renderDetails(updatedChild));
    });

    container.querySelector('#btn-delete-details').addEventListener('click', () => {
      if (onDelete) onDelete(child);
    });
  }
}

function calculateAge(dobStr) {
  if (!dobStr) return '';
  const dob = new Date(dobStr);
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) months--;
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 1) return `${months} months old`;
  return `${years} years old`;
}

function formatRelationship(rel) {
  if (!rel) return 'Parent';
  const map = {
    'MOTHER': 'Mother',
    'FATHER': 'Father',
    'GUARDIAN': 'Legal Guardian',
    'OTHER': 'Caregiver'
  };
  return map[rel.toUpperCase()] || rel;
}

function getDiagnosisDescription(key) {
  switch (key) {
    case 'LEVEL_1':
      return 'Without support in place, deficits in social communication cause noticeable impairments. Difficulty switching between activities.';
    case 'LEVEL_2':
      return 'Marked deficits in verbal and nonverbal social communication skills. Inflexibility of behavior and difficulty coping with change.';
    case 'LEVEL_3':
      return 'Severe deficits in verbal and nonverbal social communication skills cause severe impairments in functioning. Very limited initiation of social interactions.';
    case 'EVALUATION':
      return 'Initial assessment and clinical evaluation currently underway by licensed pediatric specialists.';
    default:
      return 'ASD diagnostic spectrum profile recorded by caregiver.';
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
