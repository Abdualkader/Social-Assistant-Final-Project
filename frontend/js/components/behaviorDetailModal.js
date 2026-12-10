/**
 * Behavior Detail View Modal
 * Bilingual AR/EN inspection dialog with Edit & Delete controls
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function openBehaviorDetailModal({ child, log, onEdit, onDeleted }) {
  const modalId = 'behavior-detail-modal';
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-detail-title');

  const intensity = Number(log.intensity);
  let badgeClass = 'badge-danger';
  let intensityLabel = `🔴 ${tr('beh_high_full', 'شدة مرتفعة (نوبة شديدة)', 'High Intensity (Severe)')}`;
  if (intensity <= 2) {
    badgeClass = 'badge-success';
    intensityLabel = `🟢 ${tr('beh_low_full', 'شدة منخفضة (خفيف)', 'Low Intensity (Mild)')}`;
  } else if (intensity === 3) {
    badgeClass = 'badge-warning';
    intensityLabel = `🟡 ${tr('beh_med_full', 'شدة متوسطة (ملحوظ)', 'Medium Intensity (Moderate)')}`;
  }

  const typeDisplay = formatBehaviorType(log.behavior_type, log.behavior_type_display);

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 640px;">
      <div class="modal-header">
        <h2 id="modal-detail-title" class="modal-title">
          <span aria-hidden="true">🔍</span> ${escapeHtml(tr('beh_detail_title', 'تفاصيل الملاحظة السلوكية', 'Behavior Observation Details'))}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-detail-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>

      <div class="modal-body">
        <div id="detail-modal-alert" aria-live="polite"></div>

        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 1.15rem;">
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <span style="font-size: 1.45rem;" aria-hidden="true">👶</span>
            <div>
              <div style="font-weight: 700; color: var(--text-heading); font-size: 0.96rem;">${escapeHtml(child?.name || '')}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">📅 ${escapeHtml(i18n.formatDateTime(log.timestamp))}</div>
            </div>
          </div>
          <span class="badge ${badgeClass}">${escapeHtml(intensityLabel)}</span>
        </div>

        <div style="margin-bottom: 1.15rem;">
          <div style="font-size: 0.78rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">
            ${escapeHtml(tr('beh_field_summary', 'ملخص الملاحظة', 'Observation Summary'))}
          </div>
          <h3 style="font-size: 1.25rem; font-weight: 800; margin: 0 0 0.5rem 0;">${escapeHtml(log.observation)}</h3>
          <span class="badge badge-neutral">🏷️ ${escapeHtml(typeDisplay)}</span>
        </div>

        <div style="margin-bottom: 1.15rem;">
          <div style="font-size: 0.78rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">
            ${escapeHtml(tr('beh_field_event', 'وصف الحدث', 'Event Description'))}
          </div>
          <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; font-size: 0.94rem; line-height: 1.6; color: var(--text-body); white-space: pre-wrap;">
            ${escapeHtml(log.event_description || tr('no_description', 'لا يوجد وصف مسجل.', 'No description provided.'))}
          </div>
        </div>

        <div class="responsive-split-grid">
          <div style="background: var(--warning-soft); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem;">
            <div style="font-size: 0.78rem; font-weight: 700; color: var(--warning); margin-bottom: 4px;">
              ⚡ ${escapeHtml(tr('beh_field_trigger', 'المحفز الملاحظ', 'Identified Trigger'))}
            </div>
            <div style="font-size: 0.9rem; color: var(--text-heading); line-height: 1.5;">
              ${escapeHtml(log.trigger_description || tr('none_recorded', 'لم يُسجل محفز محدد.', 'No trigger recorded.'))}
            </div>
          </div>

          <div style="background: var(--success-soft); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem;">
            <div style="font-size: 0.78rem; font-weight: 700; color: var(--success); margin-bottom: 4px;">
              🌿 ${escapeHtml(tr('beh_field_intervention', 'استراتيجية التهدئة', 'Calming Strategy'))}
            </div>
            <div style="font-size: 0.9rem; color: var(--text-heading); line-height: 1.5;">
              ${escapeHtml(log.intervention_used || tr('none_recorded_strategy', 'لم تُسجل استراتيجية تهدئة.', 'No strategy documented.'))}
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer" style="justify-content: space-between;">
        <button type="button" class="btn btn-danger-outline" id="btn-delete-from-detail">
          🗑️ ${escapeHtml(t('delete'))}
        </button>
        <div style="display: flex; gap: 8px;">
          <button type="button" class="btn btn-outline" id="btn-close-detail-bottom">${escapeHtml(t('close'))}</button>
          <button type="button" class="btn btn-primary" id="btn-edit-from-detail">
            ✏️ ${escapeHtml(t('edit'))}
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  const dismiss = attachModalDismiss(overlay);

  overlay.querySelector('#btn-close-detail-modal').addEventListener('click', dismiss);
  overlay.querySelector('#btn-close-detail-bottom').addEventListener('click', dismiss);

  overlay.querySelector('#btn-edit-from-detail').addEventListener('click', () => {
    dismiss();
    if (onEdit) onEdit(log);
  });

  const delBtn = overlay.querySelector('#btn-delete-from-detail');
  let confirmPending = false;
  delBtn.addEventListener('click', async () => {
    if (!confirmPending) {
      confirmPending = true;
      delBtn.classList.remove('btn-danger-outline');
      delBtn.classList.add('btn-danger');
      delBtn.textContent = tr('beh_confirm_del_btn', 'اضغط للتأكيد', 'Confirm Delete');
      return;
    }

    const alertBox = overlay.querySelector('#detail-modal-alert');
    try {
      const res = await api.deleteBehaviorLog(log.id);
      if (res && res.success) {
        dismiss();
        showToast(tr('beh_deleted_ok', 'تم حذف الملاحظة السلوكية.', 'Behavior observation deleted.'), 'success');
        if (onDeleted) onDeleted(log.id);
      } else {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(res?.error?.message || tr('beh_delete_err', 'تعذر حذف الملاحظة.', 'Failed to delete behavior log.'))}</div>`;
      }
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('beh_delete_err', 'تعذر حذف الملاحظة.', 'Unable to delete observation.'))}</div>`;
    }
  });
}

function formatBehaviorType(type, fallbackDisplay = '') {
  const isAr = i18n.getLang() === 'ar';
  const code = (type || '').toUpperCase();
  if (isAr) {
    const arMap = {
      SENSORY_OVERLOAD: 'فرط التحسس الحسي',
      MELTDOWN: 'نوبة انهيار حسي',
      TANTRUM: 'نوبة غضب',
      STIMMING: 'سلوك تحفيز ذاتي متكرر',
      ELOPEMENT: 'اندفاع / مغادرة المكان',
      AGGRESSION: 'سلوك عدواني',
      POSITIVE_ENGAGEMENT: 'تفاعل إيجابي',
      OTHER: 'سلوك آخر',
    };
    return arMap[code] || fallbackDisplay || 'ملاحظة سلوكية';
  }
  if (fallbackDisplay) return fallbackDisplay;
  const enMap = {
    SENSORY_OVERLOAD: 'Sensory Overload',
    MELTDOWN: 'Meltdown',
    TANTRUM: 'Tantrum',
    STIMMING: 'Repetitive Stimming',
    ELOPEMENT: 'Elopement / Wandering',
    AGGRESSION: 'Aggression',
    POSITIVE_ENGAGEMENT: 'Positive Engagement',
    OTHER: 'Other Behavior',
  };
  return enMap[code] || type || 'Observation';
}
