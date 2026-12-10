/**
 * Child Create/Edit Modal Component
 * Bilingual (AR/EN), Escape/backdrop dismissible, client & server validation.
 */

import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, attachModalDismiss } from '../ui.js?v=20261211_v10';

export function openChildModal({ child = null, onSaved, onClosed }) {
  const isEdit = Boolean(child && child.id);
  const modalId = 'child-form-modal';

  document.getElementById(modalId)?.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-child-title');

  const todayStr = new Date().toISOString().split('T')[0];

  overlay.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 id="modal-child-title" class="modal-title">
          ${isEdit
            ? (i18n.isRTL() ? `✏️ تعديل ملف: ${escapeHtml(child.name)}` : `✏️ Edit Profile: ${escapeHtml(child.name)}`)
            : `👶 ${escapeHtml(t('child.add_new_child'))}`}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-modal" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
      </div>

      <form id="child-profile-form">
        <div class="modal-body">
          <div id="child-form-alert"></div>

          <div class="form-group">
            <label for="child-input-name" class="form-label">
              ${i18n.isRTL() ? 'اسم الطفل' : "Child's Full Name"} <span class="required">*</span>
            </label>
            <input
              type="text"
              id="child-input-name"
              name="name"
              class="form-input"
              placeholder="${i18n.isRTL() ? 'مثال: ريان، ليلى، عمر' : 'e.g. Rayan, Layla, Maya'}"
              value="${escapeHtml(child?.name || '')}"
              required
              minlength="2"
              maxlength="150"
            >
            <div class="form-hint">${i18n.isRTL() ? 'حرفان على الأقل.' : 'At least 2 characters.'}</div>
          </div>

          <div class="responsive-split-grid" style="gap: 1rem;">
            <div class="form-group">
              <label for="child-input-dob" class="form-label">
                ${escapeHtml(t('child.date_of_birth'))} <span class="required">*</span>
              </label>
              <input
                type="date"
                id="child-input-dob"
                name="date_of_birth"
                class="form-input"
                value="${escapeHtml(child?.date_of_birth || '')}"
                max="${todayStr}"
                required
              >
              <div class="form-hint">${i18n.isRTL() ? 'لا يمكن اختيار تاريخ مستقبلي.' : 'Cannot be in the future.'}</div>
            </div>

            <div class="form-group">
              <label for="child-input-relationship" class="form-label">
                ${i18n.isRTL() ? 'صلة القرابة' : 'Parent Relationship'} <span class="required">*</span>
              </label>
              <select id="child-input-relationship" name="relationship" class="form-select" required>
                <option value="MOTHER" ${child?.relationship === 'MOTHER' ? 'selected' : ''}>${escapeHtml(t('relation.mother'))}</option>
                <option value="FATHER" ${child?.relationship === 'FATHER' ? 'selected' : ''}>${escapeHtml(t('relation.father'))}</option>
                <option value="GUARDIAN" ${child?.relationship === 'GUARDIAN' ? 'selected' : ''}>${escapeHtml(t('relation.guardian'))}</option>
                <option value="OTHER" ${child?.relationship === 'OTHER' ? 'selected' : ''}>${escapeHtml(t('relation.other'))}</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="child-input-diagnosis" class="form-label">
              ${escapeHtml(t('child.diagnosis'))} <span class="required">*</span>
            </label>
            <select id="child-input-diagnosis" name="diagnosis_info" class="form-select" required>
              <option value="LEVEL_1" ${child?.diagnosis_info === 'LEVEL_1' ? 'selected' : ''}>${escapeHtml(t('diagnosis.level_1'))}</option>
              <option value="LEVEL_2" ${child?.diagnosis_info === 'LEVEL_2' || !child ? 'selected' : ''}>${escapeHtml(t('diagnosis.level_2'))}</option>
              <option value="LEVEL_3" ${child?.diagnosis_info === 'LEVEL_3' ? 'selected' : ''}>${escapeHtml(t('diagnosis.level_3'))}</option>
              <option value="EVALUATION" ${child?.diagnosis_info === 'EVALUATION' ? 'selected' : ''}>${escapeHtml(t('diagnosis.evaluation'))}</option>
              <option value="OTHER" ${child?.diagnosis_info === 'OTHER' ? 'selected' : ''}>${escapeHtml(t('diagnosis.other'))}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="child-input-developmental" class="form-label">
              ${escapeHtml(t('child.dev_summary'))} <span class="required">*</span>
            </label>
            <input
              type="text"
              id="child-input-developmental"
              name="developmental_level"
              class="form-input"
              placeholder="${i18n.isRTL() ? 'مثال: كلمات بسيطة متفرقة، تدريب على التواصل البصري والحركي' : 'e.g. Emerging verbal speech (2-3 words), working on eye contact'}"
              value="${escapeHtml(child?.developmental_level || '')}"
              required
              minlength="3"
              maxlength="255"
            >
            <div class="form-hint">${i18n.isRTL() ? 'ملخص موجز للمرحلة النمائية الحالية للطفل.' : 'Brief summary of speech, motor, and cognitive stage.'}</div>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label for="child-input-sensory" class="form-label">
              ${escapeHtml(t('child.sensory_triggers'))} (${escapeHtml(t('common.optional'))})
            </label>
            <textarea
              id="child-input-sensory"
              name="sensory_notes"
              class="form-textarea"
              rows="3"
              placeholder="${i18n.isRTL() ? 'مثال: انزعاج من الأصوات المفاجئة. يهدأ بالضغط اللطيف والإضاءة الخافتة.' : 'e.g. Sensitive to loud sounds (blenders, vacuum). Calmed by deep lap pressure.'}"
              maxlength="2000"
            >${escapeHtml(child?.sensory_notes || '')}</textarea>
            <div class="form-hint">${i18n.isRTL() ? 'سياق مساند للملاحظات السلوكية وتوجيهات الذكاء الاصطناعي.' : 'Helpful context for behavior tracking and AI parenting guidance.'}</div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" id="btn-cancel-modal" class="btn btn-outline">${escapeHtml(t('common.cancel'))}</button>
          <button type="submit" id="btn-submit-child" class="btn btn-primary">
            ${escapeHtml(isEdit ? t('common.save') : t('child.add_new_child'))}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeModal = attachModalDismiss(
    overlay,
    () => {
      overlay.remove();
      if (onClosed) onClosed();
    },
    [overlay.querySelector('#btn-close-modal'), overlay.querySelector('#btn-cancel-modal')]
  );

  const form = overlay.querySelector('#child-profile-form');
  const alertBox = overlay.querySelector('#child-form-alert');
  const submitBtn = overlay.querySelector('#btn-submit-child');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';

    const name = overlay.querySelector('#child-input-name').value.trim();
    const dob = overlay.querySelector('#child-input-dob').value;
    const relationship = overlay.querySelector('#child-input-relationship').value;
    const diagnosisInfo = overlay.querySelector('#child-input-diagnosis').value;
    const developmentalLevel = overlay.querySelector('#child-input-developmental').value.trim();
    const sensoryNotes = overlay.querySelector('#child-input-sensory').value.trim();

    if (name.length < 2) {
      alertBox.innerHTML = `<div class="alert alert-danger">${i18n.isRTL() ? 'يجب أن يكون اسم الطفل حرفين على الأقل.' : 'Child name must be at least 2 characters long.'}</div>`;
      return;
    }

    if (!dob) {
      alertBox.innerHTML = `<div class="alert alert-danger">${i18n.isRTL() ? 'يرجى تحديد تاريخ ميلاد صحيح.' : 'Please select a valid date of birth.'}</div>`;
      return;
    }

    if (developmentalLevel.length < 3) {
      alertBox.innerHTML = `<div class="alert alert-danger">${i18n.isRTL() ? 'يرجى كتابة ملخص نمائي لا يقل عن 3 أحرف.' : 'Developmental summary must be at least 3 characters long.'}</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t('common.saving');

    try {
      const payload = {
        name,
        date_of_birth: dob,
        relationship,
        diagnosis_info: diagnosisInfo,
        developmental_level: developmentalLevel,
        sensory_notes: sensoryNotes
      };

      const res = isEdit
        ? await api.updateChild(child.id, payload)
        : await api.createChild(payload);

      if (res.success && res.data) {
        closeModal();
        if (onSaved) onSaved(res.data);
      } else {
        alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(t('common.error'))}</div>`;
      }
    } catch (err) {
      let msg = escapeHtml(err.message || t('common.error'));
      if (err.details && typeof err.details === 'object') {
        msg = `<ul style="margin: 0; padding-inline-start: 1.2rem;">${Object.entries(err.details)
          .map(([k, v]) => `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(Array.isArray(v) ? v.join(', ') : v)}</li>`)
          .join('')}</ul>`;
      }
      alertBox.innerHTML = `<div class="alert alert-danger">${msg}</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? t('common.save') : t('child.add_new_child');
    }
  });
}
