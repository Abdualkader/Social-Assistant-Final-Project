/**
 * Reusable Activity Completion Modal Component
 * Bilingual AR/EN score (0-100) + developmental observation notes
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function openActivityCompleteModal({ activityLog, onCompleted, onClosed }) {
  const modalId = 'activity-complete-modal';
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-complete-title');

  const actTitle = activityLog.activity_title || activityLog.activity?.title || tr('assign_activity_label', 'نشاط', 'Activity');
  const childName = activityLog.child_name || activityLog.child?.name || tr('assign_child_label', 'طفل', 'Child');
  const actCategory = activityLog.activity_category_display || activityLog.activity?.category_display || tr('act_cat_sensory', 'مهارات حسية ونمائية', 'Sensory & Developmental');
  const actIcon = activityLog.activity_icon || '✅';
  const notSetLabel = tr('prof_not_provided', 'غير محدد', 'Not set');
  const hasScore = activityLog.score !== null && activityLog.score !== undefined;

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 540px;">
      <div class="modal-header">
        <h2 id="modal-complete-title" class="modal-title">
          <span aria-hidden="true">${escapeHtml(actIcon)}</span> ${escapeHtml(tr('activity.mark_complete', 'إتمام النشاط وتسجيل النتيجة', 'Mark Activity Completed'))}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-complete-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>

      <form id="activity-complete-form" novalidate>
        <div class="modal-body">
          <div id="complete-form-alert" aria-live="polite"></div>

          <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 1.15rem;">
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 2px;">
              ${escapeHtml(tr('assign_child_label', 'الطفل:', 'Child:'))} <strong>${escapeHtml(childName)}</strong>
            </div>
            <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--text-heading); margin-bottom: 4px;">
              ${escapeHtml(actTitle)}
            </h3>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 0.8rem; color: var(--text-body);">
              <span class="badge badge-neutral">${escapeHtml(actCategory)}</span>
              <span>${escapeHtml(tr('act_assigned_date', 'تاريخ التعيين:', 'Assigned:'))} ${escapeHtml(activityLog.assigned_at ? i18n.formatDate(activityLog.assigned_at) : '')}</span>
            </div>
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <label for="complete-input-score" class="form-label" style="margin-bottom: 0;">
                ${escapeHtml(tr('act_score_label', 'درجة الإتقان / التفاعل (%)', 'Mastery / Engagement Score (%)'))}
                <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 400;">(${escapeHtml(tr('optional', 'اختياري', 'Optional'))})</span>
              </label>
              <span id="score-display-badge" style="font-weight: 700; font-size: 0.95rem; color: var(--primary); font-variant-numeric: tabular-nums;">
                ${hasScore ? `${activityLog.score}%` : escapeHtml(notSetLabel)}
              </span>
            </div>

            <input
              type="number"
              id="complete-input-score"
              name="score"
              class="form-input"
              min="0"
              max="100"
              dir="ltr"
              placeholder="${escapeHtml(tr('act_score_placeholder', 'مثال: 85', 'e.g. 85'))}"
              value="${hasScore ? activityLog.score : ''}"
            />

            <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-outline btn-sm btn-score-preset" data-val="70">70% (${escapeHtml(tr('score_satisfactory', 'مقبول', 'Satisfactory'))})</button>
              <button type="button" class="btn btn-outline btn-sm btn-score-preset" data-val="80">80% (${escapeHtml(tr('score_good', 'جيد', 'Good'))})</button>
              <button type="button" class="btn btn-outline btn-sm btn-score-preset" data-val="90">90% (${escapeHtml(tr('score_great', 'ممتاز', 'Great'))})</button>
              <button type="button" class="btn btn-outline btn-sm btn-score-preset" data-val="100">100% (${escapeHtml(tr('score_mastered', 'متقن', 'Mastered'))})</button>
            </div>
            <div class="form-hint">${escapeHtml(tr('act_score_hint', 'يجب أن تكون الدرجة عدداً صحيحاً بين 0 و 100.', 'Score must be an integer between 0 and 100.'))}</div>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label for="complete-input-notes" class="form-label">
              ${escapeHtml(tr('act_obs_notes_label', 'ملاحظات الأداء والتقدم', 'Observation Notes & Progress Remarks'))}
            </label>
            <textarea
              id="complete-input-notes"
              name="notes"
              class="form-textarea"
              rows="3"
              placeholder="${escapeHtml(tr('act_obs_notes_placeholder', 'مثال: أكمل الطفل النشاط بهدوء وتركيز وأبدى تفاعلاً إيجابياً مع الأدوات الحسية.', 'e.g. Completed the activity with calm focus and positive engagement with sensory materials.'))}"
            >${escapeHtml(activityLog.notes || '')}</textarea>
            <div class="form-hint">${escapeHtml(tr('act_obs_notes_hint', 'سجّل السلوك، مستوى التركيز، الاستجابة الحسية، أو أي تعديلات استُخدمت.', 'Record behavior, focus level, sensory responses, or adaptations used.'))}</div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-complete">${escapeHtml(t('cancel'))}</button>
          <button type="submit" class="btn btn-secondary" id="btn-submit-complete">
            <span aria-hidden="true">✅</span> ${escapeHtml(tr('act_save_complete', 'حفظ وإتمام النشاط', 'Save & Mark Completed'))}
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

  overlay.querySelector('#btn-close-complete-modal').addEventListener('click', dismiss);
  overlay.querySelector('#btn-cancel-complete').addEventListener('click', dismiss);

  const alertContainer = overlay.querySelector('#complete-form-alert');
  const form = overlay.querySelector('#activity-complete-form');
  const submitBtn = overlay.querySelector('#btn-submit-complete');
  const scoreInput = overlay.querySelector('#complete-input-score');
  const scoreBadge = overlay.querySelector('#score-display-badge');

  scoreInput.addEventListener('input', () => {
    const val = scoreInput.value.trim();
    scoreBadge.textContent = val !== '' && !Number.isNaN(Number(val)) ? `${val}%` : notSetLabel;
  });

  overlay.querySelectorAll('.btn-score-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-val');
      scoreInput.value = val;
      scoreBadge.textContent = `${val}%`;
    });
  });

  function showAlert(type, message) {
    const cls = type === 'danger' ? 'alert-error' : `alert-${type}`;
    alertContainer.innerHTML = `<div class="alert ${cls}" style="margin-bottom: 1rem; font-size: 0.9rem;">${escapeHtml(message)}</div>`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const scoreStr = scoreInput.value.trim();
    let scoreVal = null;
    if (scoreStr !== '') {
      scoreVal = parseInt(scoreStr, 10);
      if (Number.isNaN(scoreVal) || scoreVal < 0 || scoreVal > 100) {
        showAlert('danger', tr('act_score_err', 'يجب أن تكون الدرجة عدداً صحيحاً بين 0 و 100.', 'Score must be a valid integer between 0 and 100.'));
        scoreInput.focus();
        return;
      }
    }

    const notesVal = overlay.querySelector('#complete-input-notes').value.trim();
    const origHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('saving', 'جارٍ الحفظ...', 'Saving...'))}`;

    try {
      const res = await api.completeActivity(activityLog.id, {
        score: scoreVal,
        notes: notesVal,
        assignment_status: 'COMPLETED',
      });

      if (res.success && res.data) {
        dismiss();
        showToast(tr('act_complete_toast_ok', 'تم تسجيل إتمام النشاط بنجاح.', 'Activity marked completed!'), 'success');
        if (onCompleted) onCompleted(res.data);
      } else {
        showAlert('danger', res.error?.message || tr('act_complete_err', 'تعذر حفظ إتمام النشاط.', 'Failed to complete activity.'));
      }
    } catch (err) {
      showAlert('danger', err.message || tr('act_complete_err', 'حدث خطأ أثناء حفظ الإتمام.', 'An error occurred while saving completion.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  });
}
