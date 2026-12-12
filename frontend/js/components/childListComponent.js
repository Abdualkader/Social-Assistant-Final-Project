/**
 * Child Card & List Component
 * Bilingual (AR/EN), responsive grid, and accessible delete confirmation modal.
 */

import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, attachModalDismiss } from '../ui.js?v=20261211_v10';

export function renderChildListComponent(container, { children = [], onAddChild, onViewChild, onEditChild, onDeleteChild }) {
  container.innerHTML = `
    <div class="section-header-row">
      <div>
        <h2 style="font-size: 1.5rem; font-weight: 800; margin-bottom: 2px;">
          ${escapeHtml(t('nav.children'))}
        </h2>
        <p style="font-size: 0.94rem; margin-bottom: 0;">
          ${escapeHtml(children.length === 1 ? t('child.count_one') : t('child.count_many', { count: children.length }))}
        </p>
      </div>
      <div>
        <button id="btn-add-child-top" class="btn btn-primary" type="button">
          + ${escapeHtml(t('dashboard.add_child'))}
        </button>
      </div>
    </div>

    ${children.length === 0 ? renderEmptyState() : renderChildCardsGrid(children)}
  `;

  container.querySelectorAll('#btn-add-child-top, #btn-add-child-empty').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (onAddChild) onAddChild();
    });
  });

  container.querySelectorAll('.btn-view-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = btn.getAttribute('data-child-id');
      if (onViewChild) onViewChild(childId);
    });
  });

  container.querySelectorAll('.btn-edit-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = parseInt(btn.getAttribute('data-child-id'), 10);
      const child = children.find((c) => c.id === childId);
      if (child && onEditChild) onEditChild(child);
    });
  });

  container.querySelectorAll('.btn-delete-child').forEach((btn) => {
    btn.addEventListener('click', () => {
      const childId = parseInt(btn.getAttribute('data-child-id'), 10);
      const child = children.find((c) => c.id === childId);
      if (child) confirmDeleteChild(child, onDeleteChild);
    });
  });
}

function renderEmptyState() {
  return `
    <div class="empty-state-box">
      <div class="empty-state-icon" aria-hidden="true">🧸</div>
      <h3 class="empty-state-title">${escapeHtml(t('dashboard.no_children_title'))}</h3>
      <p class="empty-state-text">${escapeHtml(t('dashboard.no_children_desc'))}</p>
      <button id="btn-add-child-empty" class="btn btn-primary" type="button">
        ${escapeHtml(t('dashboard.register_child_btn'))}
      </button>
    </div>
  `;
}

function renderChildCardsGrid(children) {
  return `
    <div class="child-cards-grid">
      ${children.map((child) => renderChildCard(child)).join('')}
    </div>
  `;
}

function renderChildCard(child) {
  const ageDisplay = calculateAge(child.date_of_birth);
  const diagnosisPill = getDiagnosisBadge(child.diagnosis_info, child.diagnosis_display);
  const relationshipDisplay = formatRelationship(child.relationship, child.relationship_display);

  return `
    <article class="child-card" data-id="${child.id}">
      <div class="child-card-top">
        <div class="child-avatar-badge" aria-hidden="true">
          ${escapeHtml(child.name ? child.name[0].toUpperCase() : '👶')}
        </div>
        <div style="min-width: 0;">
          <h3 class="child-meta-name">${escapeHtml(child.name)}</h3>
          <div class="child-meta-sub">
            ${escapeHtml(ageDisplay)} • ${escapeHtml(t('child.born_prefix'))} ${escapeHtml(i18n.formatDate(child.date_of_birth))}
          </div>
        </div>
      </div>

      <div class="child-pill-tags">
        ${diagnosisPill}
        <span class="pill-tag pill-relation">
          <span aria-hidden="true">👥</span> ${escapeHtml(relationshipDisplay)}
        </span>
      </div>

      <div class="child-summary-box">
        <div style="font-weight: 700; color: #334155; margin-bottom: 4px; font-size: 0.8rem;">
          ${escapeHtml(t('child.dev_summary'))}
        </div>
        <div>${escapeHtml(child.developmental_level || t('common.not_specified'))}</div>

        ${child.sensory_notes ? `
          <div style="margin-top: 8px; font-size: 0.82rem; color: #64748b;">
            <strong>${escapeHtml(t('child.sensory_context'))}</strong> ${escapeHtml(truncateText(child.sensory_notes, 90))}
          </div>
        ` : ''}
      </div>

      <div class="child-card-actions">
        <button class="btn btn-primary btn-sm btn-view-child" data-child-id="${child.id}" style="flex: 1;" type="button">
          👁️ ${escapeHtml(t('common.details'))}
        </button>
        <button class="btn btn-outline btn-sm btn-edit-child" data-child-id="${child.id}" title="${escapeHtml(t('common.edit'))}" type="button">
          ✏️ ${escapeHtml(t('common.edit'))}
        </button>
        <button class="btn btn-danger-outline btn-sm btn-delete-child" data-child-id="${child.id}" aria-label="${escapeHtml(t('common.delete'))}" title="${escapeHtml(t('common.delete'))}" type="button">
          🗑️
        </button>
      </div>
    </article>
  `;
}

function confirmDeleteChild(child, onDeleteConfirmed) {
  const modalId = 'confirm-delete-child-modal';
  document.getElementById(modalId)?.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 440px;">
      <div class="modal-header">
        <h3 class="modal-title" style="color: var(--color-danger); display: flex; align-items: center; gap: 8px;">
          <span aria-hidden="true">⚠️</span> ${escapeHtml(t('common.delete'))}
        </h3>
        <button type="button" class="modal-close-btn" id="btn-cancel-del-x" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
      </div>
      <div class="modal-body">
        <p style="color: #334155; margin-bottom: 0; line-height: 1.6;">
          ${escapeHtml(t('child.delete_confirm', { name: child.name }))}
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="btn-cancel-del">${escapeHtml(t('common.cancel'))}</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-del" style="background: var(--color-danger); border-color: var(--color-danger);">
          ${escapeHtml(t('common.delete'))}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeModal = attachModalDismiss(
    overlay,
    () => overlay.remove(),
    [overlay.querySelector('#btn-cancel-del-x'), overlay.querySelector('#btn-cancel-del')]
  );

  overlay.querySelector('#btn-confirm-del')?.addEventListener('click', () => {
    closeModal();
    if (onDeleteConfirmed) onDeleteConfirmed(child.id);
  });
}

function getDiagnosisBadge(code, displayLabel) {
  const classes = {
    LEVEL_1: 'pill-diagnosis-level1',
    LEVEL_2: 'pill-diagnosis-level2',
    LEVEL_3: 'pill-diagnosis-level3',
    EVALUATION: 'pill-diagnosis-eval',
    OTHER: 'pill-relation'
  };
  const keyMap = {
    LEVEL_1: 'diagnosis.level_1',
    LEVEL_2: 'diagnosis.level_2',
    LEVEL_3: 'diagnosis.level_3',
    EVALUATION: 'diagnosis.evaluation',
    OTHER: 'diagnosis.other'
  };
  const cls = classes[code] || 'pill-relation';
  const label = keyMap[code] ? t(keyMap[code]) : (displayLabel || code || 'ASD');
  return `<span class="pill-tag ${cls}">🩺 ${escapeHtml(label)}</span>`;
}

function formatRelationship(rel, fallbackDisplay) {
  const map = {
    MOTHER: t('relation.mother'),
    FATHER: t('relation.father'),
    GUARDIAN: t('relation.guardian'),
    OTHER: t('relation.other')
  };
  return map[rel] || fallbackDisplay || t('relation.other');
}

function calculateAge(dobStr) {
  if (!dobStr) return '';
  try {
    const birth = new Date(dobStr);
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) years--;
    if (years <= 0) {
      let months = (now.getFullYear() - birth.getFullYear()) * 12 + m;
      if (months < 0) months = 0;
      return `${months} ${t('common.months')}`;
    }
    return `${years} ${t('common.years')}`;
  } catch {
    return '';
  }
}

function truncateText(text, max) {
  if (!text || text.length <= max) return text;
  return text.slice(0, max) + '...';
}
