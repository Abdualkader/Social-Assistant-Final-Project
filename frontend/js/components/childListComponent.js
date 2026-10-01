/**
 * Reusable Child Card & List Component
 * Week 5: Parent & Child Profile Module
 * Renders child cards grid, status badges, and empty states.
 */

export function renderChildListComponent(container, { children = [], onAddChild, onViewChild, onEditChild, onDeleteChild }) {
  container.innerHTML = `
    <div class="section-header-row">
      <div>
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 2px;">
          My Children
        </h2>
        <p style="font-size: 0.95rem; color: #64748b; margin-bottom: 0;">
          ${children.length === 1 ? '1 child profile registered' : `${children.length} children profiles registered`}
        </p>
      </div>
      <div>
        <button id="btn-add-child-top" class="btn btn-primary">
          + Add Child
        </button>
      </div>
    </div>

    ${children.length === 0 ? renderEmptyState() : renderChildCardsGrid(children)}
  `;

  // Attach Add Child buttons
  container.querySelectorAll('#btn-add-child-top, #btn-add-child-empty').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (onAddChild) onAddChild();
    });
  });

  // Attach Card Action buttons
  container.querySelectorAll('.btn-view-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = btn.getAttribute('data-child-id');
      if (onViewChild) onViewChild(childId);
    });
  });

  container.querySelectorAll('.btn-edit-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = parseInt(btn.getAttribute('data-child-id'), 10);
      const child = children.find(c => c.id === childId);
      if (child && onEditChild) onEditChild(child);
    });
  });

  container.querySelectorAll('.btn-delete-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = parseInt(btn.getAttribute('data-child-id'), 10);
      const child = children.find(c => c.id === childId);
      if (child) confirmDeleteChild(child, onDeleteChild);
    });
  });
}

function renderEmptyState() {
  return `
    <div class="empty-state-box">
      <div class="empty-state-icon" aria-hidden="true">🧸</div>
      <h3 class="empty-state-title">No Children Profiles Registered Yet</h3>
      <p class="empty-state-text">
        Welcome to Social Assistant! Start by adding your child's profile to begin tracking
        daily routines, developmental milestones, and sensory preferences.
      </p>
      <button id="btn-add-child-empty" class="btn btn-primary">
        + Add Your First Child
      </button>
    </div>
  `;
}

function renderChildCardsGrid(children) {
  return `
    <div class="child-cards-grid">
      ${children.map(child => renderChildCard(child)).join('')}
    </div>
  `;
}

function renderChildCard(child) {
  const ageDisplay = calculateAge(child.date_of_birth);
  const diagnosisPill = getDiagnosisBadge(child.diagnosis_info, child.diagnosis_display);
  const relationshipDisplay = child.relationship_display || formatRelationship(child.relationship);

  return `
    <article class="child-card" data-id="${child.id}">
      <div class="child-card-top">
        <div class="child-avatar-badge" aria-hidden="true">
          ${child.name ? child.name[0].toUpperCase() : '👶'}
        </div>
        <div>
          <h3 class="child-meta-name">${escapeHtml(child.name)}</h3>
          <div class="child-meta-sub">
            ${ageDisplay} • Born ${formatDate(child.date_of_birth)}
          </div>
        </div>
      </div>

      <div class="child-pill-tags">
        ${diagnosisPill}
        <span class="pill-tag pill-relation">
          <span>👥</span> ${relationshipDisplay}
        </span>
      </div>

      <div class="child-summary-box">
        <div style="font-weight: 600; color: #334155; margin-bottom: 4px; font-size: 0.82rem; text-transform: uppercase;">
          Developmental Summary:
        </div>
        <div>${escapeHtml(child.developmental_level || 'Developmental notes pending.')}</div>

        ${child.sensory_notes ? `
          <div style="margin-top: 8px; font-size: 0.82rem; color: #64748b;">
            <strong>Sensory Context:</strong> ${escapeHtml(truncateText(child.sensory_notes, 90))}
          </div>
        ` : ''}
      </div>

      <div class="child-card-actions">
        <button class="btn btn-primary btn-sm btn-view-child" data-child-id="${child.id}" style="flex: 1;">
          👁️ View Details
        </button>
        <button class="btn btn-outline btn-sm btn-edit-child" data-child-id="${child.id}" title="Edit profile">
          ✏️ Edit
        </button>
        <button class="btn btn-outline btn-sm btn-delete-child" data-child-id="${child.id}" title="Delete profile" style="color: #ef4444; border-color: #fca5a5;">
          🗑️
        </button>
      </div>
    </article>
  `;
}

function confirmDeleteChild(child, onDeleteConfirmed) {
  const modalId = 'confirm-delete-child-modal';
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'alertdialog');

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 440px;">
      <div class="modal-header">
        <h3 class="modal-title" style="color: #dc2626; display: flex; align-items: center; gap: 8px;">
          <span>⚠️</span> Delete Child Profile?
        </h3>
        <button type="button" class="modal-close-btn" id="btn-cancel-del-x">&times;</button>
      </div>
      <div class="modal-body">
        <p style="color: #334155; margin-bottom: 1rem; line-height: 1.5;">
          Are you sure you want to delete the profile for <strong>${escapeHtml(child.name)}</strong>?
        </p>
        <div style="background-color: #fee2e2; border: 1px solid #fecaca; border-radius: 10px; padding: 10px 14px; font-size: 0.85rem; color: #991b1b;">
          This will permanently remove ${escapeHtml(child.name)}'s developmental history, assigned activities, and behavioral logs.
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" id="btn-cancel-del" class="btn btn-outline">Cancel</button>
        <button type="button" id="btn-confirm-del" class="btn btn-sm" style="background-color: #dc2626; color: white;">
          Yes, Delete Profile
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  function close() {
    overlay.remove();
  }

  overlay.querySelector('#btn-cancel-del-x').addEventListener('click', close);
  overlay.querySelector('#btn-cancel-del').addEventListener('click', close);
  overlay.querySelector('#btn-confirm-del').addEventListener('click', async () => {
    close();
    if (onDeleteConfirmed) {
      await onDeleteConfirmed(child.id);
    }
  });
}

function calculateAge(dobStr) {
  if (!dobStr) return '';
  const dob = new Date(dobStr);
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 1) {
    return `${months} mos old`;
  }
  return `${years} yrs old`;
}

function getDiagnosisBadge(levelKey, levelDisplay) {
  let cssClass = 'pill-diagnosis-level1';
  let icon = '🟦';
  let shortText = levelDisplay || 'ASD Level 1';

  if (levelKey === 'LEVEL_2') {
    cssClass = 'pill-diagnosis-level2';
    icon = '🟨';
    shortText = 'Level 2 (Substantial Support)';
  } else if (levelKey === 'LEVEL_3') {
    cssClass = 'pill-diagnosis-level3';
    icon = '🟪';
    shortText = 'Level 3 (Very Substantial Support)';
  } else if (levelKey === 'EVALUATION') {
    cssClass = 'pill-diagnosis-eval';
    icon = '🟩';
    shortText = 'Under Clinical Evaluation';
  } else if (levelKey === 'OTHER') {
    cssClass = 'pill-relation';
    icon = '⚪';
    shortText = 'Other / Unspecified';
  } else {
    shortText = 'Level 1 (Requiring Support)';
  }

  return `<span class="pill-tag ${cssClass}">${icon} ${shortText}</span>`;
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

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

function truncateText(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '...' : str;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
