/**
 * Reusable Child Form & Modal Component
 * Week 5: Parent & Child Profile Module
 * Handles creating new child profiles and editing existing profiles with client-side & backend validation.
 */

import { api } from '../api.js';

export function openChildModal({ child = null, onSaved, onClosed }) {
  const isEdit = Boolean(child && child.id);
  const modalId = 'child-form-modal';

  // Remove any existing modal
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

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
          ${isEdit ? `✏️ Edit Profile: ${child.name}` : '👶 Add New Child Profile'}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-modal" aria-label="Close dialog">
          &times;
        </button>
      </div>

      <form id="child-profile-form">
        <div class="modal-body">
          <div id="child-form-alert"></div>

          <div class="form-group">
            <label for="child-input-name" class="form-label">
              Child's Full Name <span class="required">*</span>
            </label>
            <input
              type="text"
              id="child-input-name"
              name="name"
              class="form-input"
              placeholder="e.g. Rayan, Layla, Maya"
              value="${child?.name || ''}"
              required
              minlength="2"
              maxlength="150"
            >
            <div class="form-hint">At least 2 characters.</div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="form-group">
              <label for="child-input-dob" class="form-label">
                Date of Birth <span class="required">*</span>
              </label>
              <input
                type="date"
                id="child-input-dob"
                name="date_of_birth"
                class="form-input"
                value="${child?.date_of_birth || ''}"
                max="${todayStr}"
                required
              >
              <div class="form-hint">Cannot be in the future.</div>
            </div>

            <div class="form-group">
              <label for="child-input-relationship" class="form-label">
                Parent Relationship <span class="required">*</span>
              </label>
              <select id="child-input-relationship" name="relationship" class="form-select" required>
                <option value="MOTHER" ${child?.relationship === 'MOTHER' ? 'selected' : ''}>Mother</option>
                <option value="FATHER" ${child?.relationship === 'FATHER' ? 'selected' : ''}>Father</option>
                <option value="GUARDIAN" ${child?.relationship === 'GUARDIAN' ? 'selected' : ''}>Legal Guardian</option>
                <option value="OTHER" ${child?.relationship === 'OTHER' ? 'selected' : ''}>Other / Caregiver</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="child-input-diagnosis" class="form-label">
              ASD Diagnostic Classification <span class="required">*</span>
            </label>
            <select id="child-input-diagnosis" name="diagnosis_info" class="form-select" required>
              <option value="LEVEL_1" ${child?.diagnosis_info === 'LEVEL_1' ? 'selected' : ''}>
                Level 1 — Requiring Support (Mild challenges in social interaction & flexibility)
              </option>
              <option value="LEVEL_2" ${child?.diagnosis_info === 'LEVEL_2' || !child ? 'selected' : ''}>
                Level 2 — Requiring Substantial Support (Marked verbal/non-verbal deficits)
              </option>
              <option value="LEVEL_3" ${child?.diagnosis_info === 'LEVEL_3' ? 'selected' : ''}>
                Level 3 — Requiring Very Substantial Support (Severe deficits, limited speech)
              </option>
              <option value="EVALUATION" ${child?.diagnosis_info === 'EVALUATION' ? 'selected' : ''}>
                Under Clinical Evaluation (Assessment in progress by specialist)
              </option>
              <option value="OTHER" ${child?.diagnosis_info === 'OTHER' ? 'selected' : ''}>
                Other / Unspecified Developmental Spectrum
              </option>
            </select>
          </div>

          <div class="form-group">
            <label for="child-input-developmental" class="form-label">
              Developmental Summary <span class="required">*</span>
            </label>
            <input
              type="text"
              id="child-input-developmental"
              name="developmental_level"
              class="form-input"
              placeholder="e.g. Emerging verbal speech (2-3 words), working on eye contact & motor skills"
              value="${child?.developmental_level || ''}"
              required
              minlength="3"
              maxlength="255"
            >
            <div class="form-hint">Brief summary of speech, motor, and cognitive developmental stage.</div>
          </div>

          <div class="form-group">
            <label for="child-input-sensory" class="form-label">
              Sensory Triggers & Calming Preferences (Optional)
            </label>
            <textarea
              id="child-input-sensory"
              name="sensory_notes"
              class="form-input"
              rows="3"
              placeholder="e.g. Sensitive to sudden loud sounds (blenders, vacuum). Calmed by deep lap pressure and soft blue lighting."
              maxlength="2000"
            >${child?.sensory_notes || ''}</textarea>
            <div class="form-hint">Helpful context for behavioral observations and AI parenting guidance.</div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" id="btn-cancel-modal" class="btn btn-outline">
            Cancel
          </button>
          <button type="submit" id="btn-submit-child" class="btn btn-primary">
            ${isEdit ? 'Save Changes' : 'Create Child Profile'}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  function closeModal() {
    overlay.remove();
    if (onClosed) onClosed();
  }

  overlay.querySelector('#btn-close-modal').addEventListener('click', closeModal);
  overlay.querySelector('#btn-cancel-modal').addEventListener('click', closeModal);

  // Close on backdrop click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // Handle Form Submit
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

    // Client-side validations
    if (name.length < 2) {
      alertBox.innerHTML = `<div class="alert alert-danger">Child name must be at least 2 characters long.</div>`;
      return;
    }

    if (!dob) {
      alertBox.innerHTML = `<div class="alert alert-danger">Please select a valid date of birth.</div>`;
      return;
    }

    const selectedDate = new Date(dob);
    const today = new Date();
    if (selectedDate > today) {
      alertBox.innerHTML = `<div class="alert alert-danger">Date of birth cannot be in the future.</div>`;
      return;
    }

    if (developmentalLevel.length < 3) {
      alertBox.innerHTML = `<div class="alert alert-danger">Developmental summary must be at least 3 characters long.</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'Saving changes...' : 'Creating profile...';

    const payload = {
      name,
      date_of_birth: dob,
      relationship,
      diagnosis_info: diagnosisInfo,
      developmental_level: developmentalLevel,
      sensory_notes: sensoryNotes,
    };

    try {
      let res;
      if (isEdit) {
        res = await api.updateChild(child.id, payload);
      } else {
        res = await api.createChild(payload);
      }

      if (res.success) {
        closeModal();
        if (onSaved) onSaved(res.data);
      }
    } catch (err) {
      let errorMsg = err.message || 'Failed to save child profile.';
      if (err.details && typeof err.details === 'object') {
        const detailsList = Object.entries(err.details)
          .map(([k, v]) => `<li><strong>${k}:</strong> ${Array.isArray(v) ? v.join(', ') : v}</li>`)
          .join('');
        errorMsg = `<ul style="margin: 0; padding-left: 1rem;">${detailsList}</ul>`;
      }
      alertBox.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'Save Changes' : 'Create Child Profile';
    }
  });
}
