/**
 * Reusable Behavior Observation Log Modal ("New Behavior")
 * Supports logging and editing daily observations with bilingual AR/EN copy.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function openBehaviorLogModal({ child, log = null, onSaved, onClosed }) {
  const isEditing = Boolean(log);
  const modalId = 'behavior-log-modal';

  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-behavior-title');

  let defaultDatetime = '';
  if (isEditing && log.timestamp) {
    const dt = new Date(log.timestamp);
    const tzOffset = dt.getTimezoneOffset() * 60000;
    defaultDatetime = new Date(dt.getTime() - tzOffset).toISOString().slice(0, 16);
  } else {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    defaultDatetime = new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
  }

  const currentIntensity = isEditing ? Number(log.intensity) : 3;
  const currentType = isEditing ? (log.behavior_type || 'OTHER') : 'SENSORY_OVERLOAD';

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 650px;">
      <div class="modal-header">
        <h2 id="modal-behavior-title" class="modal-title" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span>${isEditing ? '✏️' : '📝'}</span>
          <span>${escapeHtml(isEditing ? tr('beh_edit_title', 'تعديل الملاحظة السلوكية', 'Edit Behavior Observation') : tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
          ${!isEditing ? `<span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>` : ''}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-behavior-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>

      <form id="behavior-log-form" novalidate>
        <div class="modal-body">
          <div id="behavior-form-alert" aria-live="polite"></div>

          <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem; margin-bottom: 1.15rem; display: flex; align-items: center; gap: 0.75rem;">
            <span style="font-size: 1.45rem;" aria-hidden="true">👶</span>
            <div>
              <div style="font-weight: 700; color: var(--text-heading); font-size: 0.96rem;">${escapeHtml(child?.name || '')}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">
                ${escapeHtml(tr('beh_modal_context', 'تسجيل ملاحظة سلوكية دقيقة لهذا الطفل', 'Recording daily behavioral observation for this child'))}
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="behavior-input-observation" class="form-label">
              ${escapeHtml(tr('beh_field_summary', 'ملخص الملاحظة (العنوان)', 'Observation Summary (Title)'))} <span class="required">*</span>
            </label>
            <input
              type="text"
              id="behavior-input-observation"
              name="observation"
              class="form-input"
              required
              maxlength="120"
              placeholder="${escapeHtml(tr('beh_summary_placeholder', 'مثال: استجابة هادئة للملمس الحسي أو انزعاج من صوت مرتفع', 'e.g., Calm focus during puzzle or sensory overload in loud room'))}"
              value="${log ? escapeHtml(log.observation || '') : ''}"
            />
            <div class="form-hint">${escapeHtml(tr('beh_summary_hint', 'ملخص موجز للسلوك الملاحظ.', 'Brief headline summarizing the observed behavior.'))}</div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="behavior-input-type" class="form-label">
                ${escapeHtml(tr('beh_field_type', 'فئة السلوك', 'Behavior Category'))} <span class="required">*</span>
              </label>
              <select id="behavior-input-type" name="behavior_type" class="form-select" required>
                <option value="SENSORY_OVERLOAD" ${currentType === 'SENSORY_OVERLOAD' ? 'selected' : ''}>${escapeHtml(tr('beh_type_sensory', 'فرط التحسس الحسي', 'Sensory Overload'))}</option>
                <option value="MELTDOWN" ${currentType === 'MELTDOWN' ? 'selected' : ''}>${escapeHtml(tr('beh_type_meltdown', 'نوبة انهيار حسي', 'Meltdown'))}</option>
                <option value="TANTRUM" ${currentType === 'TANTRUM' ? 'selected' : ''}>${escapeHtml(tr('beh_type_tantrum', 'نوبة غضب', 'Tantrum'))}</option>
                <option value="STIMMING" ${currentType === 'STIMMING' ? 'selected' : ''}>${escapeHtml(tr('beh_type_stimming', 'سلوك تحفيز ذاتي متكرر', 'Repetitive Stimming'))}</option>
                <option value="ELOPEMENT" ${currentType === 'ELOPEMENT' ? 'selected' : ''}>${escapeHtml(tr('beh_type_elopement', 'اندفاع / مغادرة المكان', 'Elopement / Wandering'))}</option>
                <option value="AGGRESSION" ${currentType === 'AGGRESSION' ? 'selected' : ''}>${escapeHtml(tr('beh_type_aggression', 'سلوك عدواني', 'Aggression'))}</option>
                <option value="POSITIVE_ENGAGEMENT" ${currentType === 'POSITIVE_ENGAGEMENT' ? 'selected' : ''}>${escapeHtml(tr('beh_type_positive', 'تفاعل إيجابي', 'Positive Engagement'))}</option>
                <option value="OTHER" ${currentType === 'OTHER' ? 'selected' : ''}>${escapeHtml(tr('beh_type_other', 'سلوك آخر', 'Other Behavior'))}</option>
              </select>
            </div>

            <div class="form-group">
              <label for="behavior-input-timestamp" class="form-label">
                ${escapeHtml(tr('beh_field_timestamp', 'تاريخ ووقت الحدوث', 'Date & Time'))} <span class="required">*</span>
              </label>
              <input
                type="datetime-local"
                id="behavior-input-timestamp"
                name="timestamp"
                class="form-input"
                required
                dir="ltr"
                value="${defaultDatetime}"
              />
            </div>
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <label class="form-label" style="margin-bottom: 0;">
                ${escapeHtml(tr('beh_field_intensity', 'شدة السلوك', 'Intensity Level'))} <span class="required">*</span>
              </label>
              <span id="intensity-selected-label" style="font-size: 0.86rem; font-weight: 700; color: var(--primary);">
                ${escapeHtml(getIntensityLabel(currentIntensity))}
              </span>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;" id="intensity-pill-selector">
              <label style="cursor: pointer; margin: 0;">
                <input type="radio" name="intensity" value="1" class="sr-only intensity-radio" ${currentIntensity <= 2 ? 'checked' : ''} />
                <div class="intensity-pill-box" data-level="low" style="padding: 10px; border: 2px solid ${currentIntensity <= 2 ? 'var(--success)' : 'var(--border)'}; background: ${currentIntensity <= 2 ? 'var(--success-soft)' : 'var(--surface)'}; border-radius: var(--radius-md); text-align: center;">
                  <div style="font-size: 1.25rem;">🟢</div>
                  <div style="font-weight: 700; color: var(--success); font-size: 0.9rem;">${escapeHtml(tr('beh_low', 'منخفضة', 'Low'))}</div>
                  <div style="font-size: 0.74rem; color: var(--text-muted);">${escapeHtml(tr('beh_low_sub', 'خفيف / هادئ', 'Mild / Calm'))}</div>
                </div>
              </label>

              <label style="cursor: pointer; margin: 0;">
                <input type="radio" name="intensity" value="3" class="sr-only intensity-radio" ${currentIntensity === 3 ? 'checked' : ''} />
                <div class="intensity-pill-box" data-level="medium" style="padding: 10px; border: 2px solid ${currentIntensity === 3 ? 'var(--warning)' : 'var(--border)'}; background: ${currentIntensity === 3 ? 'var(--warning-soft)' : 'var(--surface)'}; border-radius: var(--radius-md); text-align: center;">
                  <div style="font-size: 1.25rem;">🟡</div>
                  <div style="font-weight: 700; color: var(--warning); font-size: 0.9rem;">${escapeHtml(tr('beh_medium', 'متوسطة', 'Medium'))}</div>
                  <div style="font-size: 0.74rem; color: var(--text-muted);">${escapeHtml(tr('beh_med_sub', 'ملحوظ / توتر', 'Moderate'))}</div>
                </div>
              </label>

              <label style="cursor: pointer; margin: 0;">
                <input type="radio" name="intensity" value="5" class="sr-only intensity-radio" ${currentIntensity >= 4 ? 'checked' : ''} />
                <div class="intensity-pill-box" data-level="high" style="padding: 10px; border: 2px solid ${currentIntensity >= 4 ? 'var(--danger)' : 'var(--border)'}; background: ${currentIntensity >= 4 ? 'var(--danger-soft)' : 'var(--surface)'}; border-radius: var(--radius-md); text-align: center;">
                  <div style="font-size: 1.25rem;">🔴</div>
                  <div style="font-weight: 700; color: var(--danger); font-size: 0.9rem;">${escapeHtml(tr('beh_high', 'مرتفعة', 'High'))}</div>
                  <div style="font-size: 0.74rem; color: var(--text-muted);">${escapeHtml(tr('beh_high_sub', 'شديد / نوبة', 'Severe'))}</div>
                </div>
              </label>
            </div>
          </div>

          <div class="form-group">
            <label for="behavior-input-event" class="form-label">
              ${escapeHtml(tr('beh_field_event', 'وصف الحدث بالتفصيل', 'Event Description'))} <span class="required">*</span>
            </label>
            <textarea
              id="behavior-input-event"
              name="event_description"
              class="form-textarea"
              rows="3"
              required
              placeholder="${escapeHtml(tr('beh_event_placeholder', 'صف ما حدث بالتفصيل (استجابة الطفل، المدة، والسياق المحيط)...', 'Describe what occurred, duration, and the surrounding context...'))}"
            >${log ? escapeHtml(log.event_description || '') : ''}</textarea>
          </div>

          <div class="form-group">
            <label for="behavior-input-trigger" class="form-label">
              ${escapeHtml(tr('beh_field_trigger', 'المحفز / المثير البيئي', 'Identified Trigger'))}
              <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 400;">(${escapeHtml(tr('optional', 'اختياري', 'Optional'))})</span>
            </label>
            <input
              type="text"
              id="behavior-input-trigger"
              name="trigger_description"
              class="form-input"
              maxlength="2000"
              placeholder="${escapeHtml(tr('beh_trigger_placeholder', 'مثال: صوت مرتفع، تغيير مفاجئ في الروتين، إضاءة ساطعة', 'e.g., Loud noise, sudden routine change, bright lights'))}"
              value="${log ? escapeHtml(log.trigger_description || '') : ''}"
            />
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label for="behavior-input-intervention" class="form-label">
              ${escapeHtml(tr('beh_field_intervention', 'استراتيجية التهدئة المستخدمة', 'Calming Strategy / Intervention Used'))}
              <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 400;">(${escapeHtml(tr('optional', 'اختياري', 'Optional'))})</span>
            </label>
            <input
              type="text"
              id="behavior-input-intervention"
              name="intervention_used"
              class="form-input"
              maxlength="2000"
              placeholder="${escapeHtml(tr('beh_intervention_placeholder', 'مثال: سماعات عازلة للصوت، زاوية هادئة، عدّ تنفسي تدريجي', 'e.g., Noise-cancelling headphones, quiet corner, guided breathing'))}"
              value="${log ? escapeHtml(log.intervention_used || '') : ''}"
            />
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-behavior">${escapeHtml(t('cancel'))}</button>
          <button type="submit" class="btn btn-primary" id="btn-save-behavior">
            ${escapeHtml(isEditing ? tr('save_changes', 'حفظ التعديلات', 'Save Changes') : tr('beh_save_new_btn', 'حفظ السلوك الجديد', 'Save New Behavior'))}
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

  overlay.querySelector('#btn-close-behavior-modal').addEventListener('click', dismiss);
  overlay.querySelector('#btn-cancel-behavior').addEventListener('click', dismiss);

  setTimeout(() => {
    overlay.querySelector('#behavior-input-observation')?.focus();
  }, 80);

  const intensityRadios = overlay.querySelectorAll('.intensity-radio');
  const intensityBoxes = overlay.querySelectorAll('.intensity-pill-box');
  const intensityLabel = overlay.querySelector('#intensity-selected-label');

  intensityRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      const val = Number(radio.value);
      intensityLabel.textContent = getIntensityLabel(val);
      intensityBoxes.forEach((box) => {
        const level = box.getAttribute('data-level');
        const active = (level === 'low' && val <= 2) || (level === 'medium' && val === 3) || (level === 'high' && val >= 4);
        const color = level === 'low' ? 'var(--success)' : level === 'medium' ? 'var(--warning)' : 'var(--danger)';
        const bg = level === 'low' ? 'var(--success-soft)' : level === 'medium' ? 'var(--warning-soft)' : 'var(--danger-soft)';
        box.style.borderColor = active ? color : 'var(--border)';
        box.style.background = active ? bg : 'var(--surface)';
      });
    });
  });

  const form = overlay.querySelector('#behavior-log-form');
  const alertContainer = overlay.querySelector('#behavior-form-alert');
  const submitBtn = overlay.querySelector('#btn-save-behavior');

  function showAlert(msg, type = 'danger') {
    const cls = type === 'danger' ? 'alert-error' : `alert-${type}`;
    alertContainer.innerHTML = `<div class="alert ${cls}" style="margin-bottom: 1rem; font-size: 0.9rem;">${escapeHtml(msg)}</div>`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const observation = form.observation.value.trim();
    const eventDescription = form.event_description.value.trim();
    const triggerDescription = form.trigger_description.value.trim();
    const interventionUsed = form.intervention_used.value.trim();
    const behaviorType = form.behavior_type.value;
    const timestampValue = form.timestamp.value;

    const selectedRadio = overlay.querySelector('.intensity-radio:checked');
    const intensity = selectedRadio ? Number(selectedRadio.value) : 3;

    if (observation.length < 3) {
      showAlert(tr('beh_err_summary_len', 'يجب أن يكون ملخص الملاحظة 3 أحرف على الأقل.', 'Observation summary must be at least 3 characters long.'));
      form.observation.focus();
      return;
    }

    if (eventDescription.length < 3) {
      showAlert(tr('beh_err_event_len', 'يجب أن يكون وصف الحدث 3 أحرف على الأقل.', 'Event description must be at least 3 characters long.'));
      form.event_description.focus();
      return;
    }

    let timestampISO = new Date().toISOString();
    if (timestampValue) {
      const parsedTime = new Date(timestampValue);
      if (parsedTime.getTime() > Date.now() + 5 * 60000) {
        showAlert(tr('beh_err_future_time', 'لا يمكن أن يكون تاريخ الملاحظة في المستقبل.', 'Observation timestamp cannot be set to a future time.'));
        form.timestamp.focus();
        return;
      }
      timestampISO = parsedTime.toISOString();
    }

    const payload = {
      observation,
      event_description: eventDescription,
      trigger_description: triggerDescription,
      intervention_used: interventionUsed,
      behavior_type: behaviorType,
      intensity,
      timestamp: timestampISO,
    };

    const origText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('saving', 'جارٍ الحفظ...', 'Saving...'))}`;

    try {
      const response = isEditing
        ? await api.updateBehaviorLog(log.id, payload)
        : await api.createChildBehaviorLog(child.id, payload);

      if (response && response.success) {
        dismiss();
        showToast(
          isEditing
            ? tr('beh_updated_ok', 'تم تحديث الملاحظة السلوكية.', 'Behavior observation updated!')
            : tr('beh_created_ok', 'تم تسجيل السلوك الجديد بنجاح.', 'New behavior recorded successfully!'),
          'success'
        );
        if (onSaved) onSaved(response.data);
      } else {
        showAlert(response?.error?.message || tr('beh_save_err', 'تعذر حفظ الملاحظة السلوكية.', 'Failed to save behavior observation.'));
      }
    } catch (err) {
      showAlert(err.message || tr('beh_save_err', 'حدث خطأ أثناء حفظ الملاحظة.', 'An error occurred while saving the behavior observation.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origText;
    }
  });
}

function getIntensityLabel(val) {
  if (val <= 2) return `🟢 ${tr('beh_low_full', 'منخفضة (خفيف)', 'Low (Mild)')}`;
  if (val === 3) return `🟡 ${tr('beh_med_full', 'متوسطة (ملحوظ)', 'Medium (Moderate)')}`;
  return `🔴 ${tr('beh_high_full', 'مرتفعة (شديد)', 'High (Severe)')}`;
}
