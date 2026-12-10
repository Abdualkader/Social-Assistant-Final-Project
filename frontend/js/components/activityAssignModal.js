/**
 * Reusable Activity Assignment Modal Component
 * Bilingual AR/EN with accessible modal dismissal & toast feedback
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function openActivityAssignModal({ child = null, activity = null, onAssigned, onClosed }) {
  const modalId = 'activity-assign-modal';
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-assign-title');

  const isAr = i18n.getLang() === 'ar';

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 560px;">
      <div class="modal-header">
        <h2 id="modal-assign-title" class="modal-title">
          <span aria-hidden="true">🎯</span> ${escapeHtml(tr('activity.assign_to_child', 'تعيين نشاط للطفل', 'Assign Activity to Child'))}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-assign-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>

      <form id="activity-assign-form" novalidate>
        <div class="modal-body">
          <div id="assign-form-alert" aria-live="polite"></div>

          <div class="form-group">
            <label for="assign-input-child" class="form-label">
              ${escapeHtml(tr('assign_child_label', 'الطفل', 'Child'))} <span class="required">*</span>
            </label>
            ${
              child
                ? `
              <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem; display: flex; align-items: center; gap: 0.75rem;">
                <span style="font-size: 1.4rem;" aria-hidden="true">👶</span>
                <div>
                  <div style="font-weight: 700; color: var(--text-heading);">${escapeHtml(child.name)}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted); font-variant-numeric: tabular-nums;">
                    #${child.id} • ${escapeHtml(child.diagnosis_display || child.diagnosis_info || tr('diag_default', 'طيف التوحد', 'ASD Spectrum'))}
                  </div>
                </div>
              </div>
              <input type="hidden" id="assign-input-child" name="child_id" value="${child.id}">
            `
                : `
              <select id="assign-input-child" name="child_id" class="form-select" required>
                <option value="">${escapeHtml(tr('loading', 'جارٍ التحميل...', 'Loading...'))}</option>
              </select>
            `
            }
          </div>

          <div class="form-group">
            <label for="assign-input-activity" class="form-label">
              ${escapeHtml(tr('assign_activity_label', 'النشاط', 'Activity'))} <span class="required">*</span>
            </label>
            ${
              activity
                ? `
              <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem; display: flex; align-items: center; gap: 0.75rem;">
                <span style="font-size: 1.4rem;" aria-hidden="true">${escapeHtml(activity.icon || '🧩')}</span>
                <div>
                  <div style="font-weight: 700; color: var(--text-heading);">${escapeHtml(activity.title)}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">
                    ${escapeHtml((isAr ? activity.category_ar : null) || activity.category_display || activity.category || '')}
                    • ${escapeHtml((isAr ? activity.difficulty_ar : null) || activity.difficulty_display || activity.difficulty || '')}
                  </div>
                </div>
              </div>
              <input type="hidden" id="assign-input-activity" name="activity_id" value="${activity.id}">
            `
                : `
              <select id="assign-input-activity" name="activity_id" class="form-select" required>
                <option value="">${escapeHtml(tr('assign_loading_acts', 'جارٍ تحميل الأنشطة...', 'Loading activities...'))}</option>
              </select>
            `
            }
            <div id="activity-preview-container" style="margin-top: 8px;"></div>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label for="assign-input-notes" class="form-label">
              ${escapeHtml(tr('assign_notes_label', 'ملاحظات ولي الأمر أو الأخصائي', 'Parent / Specialist Notes'))}
              <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 400;">(${escapeHtml(tr('optional', 'اختياري', 'Optional'))})</span>
            </label>
            <textarea
              id="assign-input-notes"
              name="notes"
              class="form-textarea"
              rows="3"
              placeholder="${escapeHtml(tr('assign_notes_placeholder', 'مثال: جرّب هذا النشاط الحسي لمدة 15 دقيقة قبل وقت النوم في غرفة هادئة.', 'e.g., Try this sensory activity for 15 minutes before bedtime with calm lighting.'))}"
            ></textarea>
            <div class="form-hint">${escapeHtml(tr('assign_notes_hint', 'أضف الأهداف المحددة أو التعديلات البيئية أو خطوات الإرشاد.', 'Add specific goals, sensory adaptations, or instructions.'))}</div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-assign">${escapeHtml(t('cancel'))}</button>
          <button type="submit" class="btn btn-primary" id="btn-submit-assign">
            <span aria-hidden="true">🎯</span> ${escapeHtml(tr('activity.assign_to_child', 'تعيين النشاط للطفل', 'Assign Activity to Child'))}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  const dismiss = attachModalDismiss(overlay, () => {
    if (onClosed) onClosed();
  });

  overlay.querySelector('#btn-close-assign-modal').addEventListener('click', dismiss);
  overlay.querySelector('#btn-cancel-assign').addEventListener('click', dismiss);

  const alertContainer = overlay.querySelector('#assign-form-alert');
  const form = overlay.querySelector('#activity-assign-form');
  const submitBtn = overlay.querySelector('#btn-submit-assign');
  let allActivities = [];

  function showAlert(type, message) {
    const cls = type === 'danger' ? 'alert-error' : `alert-${type}`;
    alertContainer.innerHTML = `<div class="alert ${cls}" style="margin-bottom: 1rem; font-size: 0.9rem;">${escapeHtml(message)}</div>`;
  }

  function renderActivityPreview(act) {
    const box = overlay.querySelector('#activity-preview-container');
    if (!act) {
      box.innerHTML = '';
      return;
    }
    const snippet = act.target_skill || (act.description ? act.description.slice(0, 120) + (act.description.length > 120 ? '...' : '') : '');
    box.innerHTML = `
      <div style="background: var(--surface-muted); border-radius: var(--radius-md); padding: 0.65rem 0.85rem; font-size: 0.84rem; color: var(--text-body); border: 1px solid var(--border);">
        <div style="font-weight: 600; margin-bottom: 4px;">${escapeHtml(snippet)}</div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; font-size: 0.76rem; color: var(--text-muted);">
          <span>🎯 ${escapeHtml(tr('assign_skill', 'المهارة:', 'Skill:'))} ${escapeHtml(act.target_skill || tr('general', 'عام', 'General'))}</span>
          <span>•</span>
          <span style="font-variant-numeric: tabular-nums;">⏱️ ${escapeHtml(tr('assign_duration', 'المدة:', 'Duration:'))} ${act.duration_minutes || 15} ${escapeHtml(tr('minutes_short', 'د', 'min'))}</span>
        </div>
      </div>
    `;
  }

  (async function initDropdowns() {
    try {
      if (!child) {
        const childSelect = overlay.querySelector('#assign-input-child');
        const childRes = await api.getChildren();
        if (childRes.success && Array.isArray(childRes.data) && childRes.data.length > 0) {
          childSelect.innerHTML =
            `<option value="">${escapeHtml(tr('assign_select_child', '-- اختر الطفل --', '-- Select Child --'))}</option>` +
            childRes.data.map((c) => `<option value="${c.id}">${escapeHtml(c.name)} (#${c.id})</option>`).join('');
        } else {
          childSelect.innerHTML = `<option value="">${escapeHtml(tr('assign_no_children', 'لا يوجد أطفال بعد. أضف ملف طفل أولاً.', 'No children found. Add a child profile first.'))}</option>`;
        }
      }

      if (!activity) {
        const actSelect = overlay.querySelector('#assign-input-activity');
        const actRes = await api.getActivities();
        if (actRes.success && Array.isArray(actRes.data) && actRes.data.length > 0) {
          allActivities = actRes.data;
          actSelect.innerHTML =
            `<option value="">${escapeHtml(tr('assign_select_act', '-- اختر نشاطاً من المكتبة --', '-- Select Activity from Library --'))}</option>` +
            actRes.data
              .map(
                (a) =>
                  `<option value="${a.id}">${escapeHtml(a.title)} (${escapeHtml(a.category_display || a.category)} - ${escapeHtml(a.difficulty_display || a.difficulty)})</option>`
              )
              .join('');

          actSelect.addEventListener('change', () => {
            const selectedId = parseInt(actSelect.value, 10);
            renderActivityPreview(allActivities.find((a) => a.id === selectedId));
          });
        } else {
          actSelect.innerHTML = `<option value="">${escapeHtml(tr('assign_no_acts', 'لا توجد أنشطة متاحة', 'No activities available'))}</option>`;
        }
      }
    } catch (err) {
      showAlert('danger', err.message || tr('assign_load_err', 'تعذر تحميل الخيارات.', 'Failed to load options.'));
    }
  })();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const childIdVal = overlay.querySelector('#assign-input-child').value;
    const activityIdVal = overlay.querySelector('#assign-input-activity').value;
    const notesVal = overlay.querySelector('#assign-input-notes').value.trim();

    if (!childIdVal) {
      showAlert('danger', tr('assign_err_child', 'يرجى اختيار الطفل.', 'Please select a child.'));
      return;
    }
    if (!activityIdVal) {
      showAlert('danger', tr('assign_err_act', 'يرجى اختيار النشاط للتعيين.', 'Please select an activity to assign.'));
      return;
    }

    const origBtnHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('assign_submitting', 'جارٍ التعيين...', 'Assigning...'))}`;

    try {
      const res = await api.assignActivity({
        child_id: parseInt(childIdVal, 10),
        activity_id: parseInt(activityIdVal, 10),
        notes: notesVal,
      });

      if (res.success && res.data) {
        dismiss();
        showToast(tr('assign_toast_ok', 'تم تعيين النشاط بنجاح.', 'Activity assigned successfully!'), 'success');
        if (onAssigned) onAssigned(res.data);
      } else {
        showAlert('danger', res.error?.message || tr('assign_err_fail', 'فشل تعيين النشاط.', 'Failed to assign activity.'));
      }
    } catch (err) {
      showAlert('danger', err.message || tr('assign_err_generic', 'حدث خطأ أثناء تعيين النشاط.', 'An error occurred during assignment.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnHtml;
    }
  });
}
