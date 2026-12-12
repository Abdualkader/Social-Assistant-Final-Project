/**
 * Behavior Tracker Component — Daily Behavior Observation Logs
 * Features "New Behavior" quick entry, intensity & date filters, and bilingual AR/EN UI.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';
import { openBehaviorLogModal } from './behaviorLogModal.js?v=20261211_v10';
import { openBehaviorDetailModal } from './behaviorDetailModal.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function renderBehaviorComponent(container, { selectedChildId = null, openNewModal = false } = {}) {
  let childrenList = [];
  let currentChildId = selectedChildId ? Number(selectedChildId) : null;
  let currentDate = '';
  let currentIntensity = 'all';
  let currentType = 'all';
  let behaviorLogs = [];

  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('beh_loading_workspace', 'جارٍ تحميل متابع السلوك...', 'Loading Behavior Tracker...'))}</p>
    </div>
  `;

  try {
    const childRes = await api.getChildren();
    if (!childRes.success || !Array.isArray(childRes.data) || childRes.data.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👶</div>
          <h2>${escapeHtml(tr('beh_no_children_title', 'لا توجد ملفات أطفال مرتبطة', 'No Child Profiles Yet'))}</h2>
          <p>${escapeHtml(tr('beh_no_children_desc', 'أضف ملف طفل أولاً لتسجيل الملاحظات السلوكية والمحفزات الحسية.', 'Add a child profile first to begin logging behavioral observations and sensory triggers.'))}</p>
          <a href="#/children" class="btn btn-primary">${escapeHtml(tr('dash_add_child', 'إضافة ملف طفل', 'Add Child Profile'))}</a>
        </div>
      `;
      return;
    }

    childrenList = childRes.data;
    if (!currentChildId || !childrenList.some((c) => c.id === currentChildId)) {
      currentChildId = childrenList[0].id;
    }

    renderShell();
    await loadLogs();

    if (openNewModal) {
      const childObj = childrenList.find((c) => c.id === currentChildId);
      if (childObj) {
        openBehaviorLogModal({ child: childObj, onSaved: () => loadLogs() });
      }
    }
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('beh_load_err', 'تعذر تحميل البيانات السلوكية.', 'Failed to load behavior tracker.'))}
      </div>
    `;
  }

  function renderShell() {
    container.innerHTML = `
      <div class="behavior-page">
        <div class="page-header" style="margin-bottom: 1.5rem;">
          <div class="page-header-meta">
            <h1>
              <span aria-hidden="true">📋</span>
              ${escapeHtml(tr('new_behavior', 'سلوك جديد ومتابعة السلوك', 'New Behavior & Daily Tracker'))}
              <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
            </h1>
            <p>${escapeHtml(tr('beh_page_sub', 'سجّل الملاحظات السلوكية، المحفزات البيئية، ومستوى الشدة، واستراتيجيات التهدئة بدقة.', 'Log behavioral observations, environmental triggers, intensity levels, and calming strategies.'))}</p>
          </div>
          <div class="page-header-actions">
            <button id="btn-open-new-behavior" type="button" class="btn btn-primary">
              <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
              <span>+ ${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
            </button>
          </div>
        </div>

        <!-- Filters Card -->
        <section class="card" style="margin-bottom: 1.5rem; padding: 1.15rem;">
          <div class="filter-grid">
            <div class="form-group" style="margin-bottom: 0;">
              <label for="beh-child-select">${escapeHtml(tr('select_child', 'اختيار الطفل', 'Select Child'))}</label>
              <select id="beh-child-select" class="form-select">
                ${childrenList.map((c) => `<option value="${c.id}" ${c.id === currentChildId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="beh-type-filter">${escapeHtml(tr('beh_type_filter', 'نوع السلوك', 'Behavior Type'))}</label>
              <select id="beh-type-filter" class="form-select">
                <option value="all">${escapeHtml(tr('all_types', 'جميع الأنواع', 'All Types'))}</option>
                <option value="SENSORY_OVERLOAD">${escapeHtml(formatBehaviorType('SENSORY_OVERLOAD'))}</option>
                <option value="MELTDOWN">${escapeHtml(formatBehaviorType('MELTDOWN'))}</option>
                <option value="TANTRUM">${escapeHtml(formatBehaviorType('TANTRUM'))}</option>
                <option value="STIMMING">${escapeHtml(formatBehaviorType('STIMMING'))}</option>
                <option value="ELOPEMENT">${escapeHtml(formatBehaviorType('ELOPEMENT'))}</option>
                <option value="AGGRESSION">${escapeHtml(formatBehaviorType('AGGRESSION'))}</option>
                <option value="POSITIVE_ENGAGEMENT">${escapeHtml(formatBehaviorType('POSITIVE_ENGAGEMENT'))}</option>
                <option value="OTHER">${escapeHtml(formatBehaviorType('OTHER'))}</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="beh-date-filter">${escapeHtml(tr('beh_filter_date', 'التاريخ', 'Date Filter'))}</label>
              <input type="date" id="beh-date-filter" class="form-input" value="${escapeHtml(currentDate)}" />
            </div>

            <div class="form-group" style="margin-bottom: 0; display: flex; flex-direction: column; justify-content: flex-end;">
              <button type="button" id="btn-beh-reset" class="btn btn-outline">${escapeHtml(tr('reset_filters', 'إعادة ضبط الفلاتر', 'Clear Filters'))}</button>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; margin-top: 1rem; padding-top: 0.9rem; border-top: 1px solid var(--border);">
            <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-body);">${escapeHtml(tr('beh_intensity_label', 'مستوى الشدة:', 'Intensity:'))}</span>
            <button type="button" class="btn-filter-tab active beh-int-btn" data-intensity="all">${escapeHtml(tr('all', 'الكل', 'All'))} (<span id="beh-cnt-all">0</span>)</button>
            <button type="button" class="btn-filter-tab beh-int-btn" data-intensity="low">🟢 ${escapeHtml(tr('beh_low', 'منخفضة', 'Low'))} (<span id="beh-cnt-low">0</span>)</button>
            <button type="button" class="btn-filter-tab beh-int-btn" data-intensity="medium">🟡 ${escapeHtml(tr('beh_medium', 'متوسطة', 'Medium'))} (<span id="beh-cnt-med">0</span>)</button>
            <button type="button" class="btn-filter-tab beh-int-btn" data-intensity="high">🔴 ${escapeHtml(tr('beh_high', 'مرتفعة', 'High'))} (<span id="beh-cnt-high">0</span>)</button>
          </div>
        </section>

        <!-- Summary Metrics -->
        <div class="analytics-summary-grid" style="margin-bottom: 1.5rem;">
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="beh-stat-total">0</div>
            <div class="stat-mini-label">${escapeHtml(tr('beh_total_obs', 'إجمالي الملاحظات', 'Total Observations'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="beh-stat-low" style="color: var(--success);">0</div>
            <div class="stat-mini-label">🟢 ${escapeHtml(tr('beh_low_intensity', 'شدة منخفضة', 'Low Intensity'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="beh-stat-med" style="color: var(--warning);">0</div>
            <div class="stat-mini-label">🟡 ${escapeHtml(tr('beh_med_intensity', 'شدة متوسطة', 'Medium Intensity'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="beh-stat-high" style="color: var(--danger);">0</div>
            <div class="stat-mini-label">🔴 ${escapeHtml(tr('beh_high_intensity', 'شدة مرتفعة', 'High Intensity'))}</div>
          </div>
        </div>

        <div id="beh-logs-list"></div>
      </div>
    `;

    const childSelect = container.querySelector('#beh-child-select');
    const typeSelect = container.querySelector('#beh-type-filter');
    const dateInput = container.querySelector('#beh-date-filter');

    childSelect.addEventListener('change', () => {
      currentChildId = Number(childSelect.value);
      loadLogs();
    });

    typeSelect.addEventListener('change', () => {
      currentType = typeSelect.value;
      renderLogs();
    });

    dateInput.addEventListener('change', () => {
      currentDate = dateInput.value;
      loadLogs();
    });

    container.querySelector('#btn-beh-reset').addEventListener('click', () => {
      currentDate = '';
      currentIntensity = 'all';
      currentType = 'all';
      dateInput.value = '';
      typeSelect.value = 'all';
      container.querySelectorAll('.beh-int-btn').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-intensity') === 'all');
      });
      loadLogs();
    });

    container.querySelectorAll('.beh-int-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.beh-int-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentIntensity = btn.getAttribute('data-intensity');
        renderLogs();
      });
    });

    container.querySelector('#btn-open-new-behavior').addEventListener('click', () => {
      const childObj = childrenList.find((c) => c.id === currentChildId);
      if (!childObj) return;
      openBehaviorLogModal({
        child: childObj,
        onSaved: () => loadLogs(),
      });
    });
  }

  async function loadLogs() {
    const listArea = container.querySelector('#beh-logs-list');
    if (!listArea) return;
    listArea.innerHTML = `
      <div class="loading-placeholder" style="padding: 2rem;">
        <span class="spinner-inline" aria-hidden="true"></span>
        <span>${escapeHtml(tr('beh_loading_obs', 'جارٍ تحميل الملاحظات السلوكية...', 'Loading observations...'))}</span>
      </div>
    `;

    try {
      const params = currentDate ? { date: currentDate } : {};
      const res = await api.getChildBehaviorLogs(currentChildId, params);
      if (!res.success || !Array.isArray(res.data)) {
        listArea.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('beh_load_err', 'تعذر تحميل السجل السلوكي.', 'Failed to load behavior logs.'))}</div>`;
        return;
      }
      behaviorLogs = res.data;
      updateCounts();
      renderLogs();
    } catch (err) {
      listArea.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('beh_load_err', 'حدث خطأ أثناء تحميل السجلات.', 'Error loading logs.'))}</div>`;
    }
  }

  function updateCounts() {
    const total = behaviorLogs.length;
    const low = behaviorLogs.filter((l) => Number(l.intensity) <= 2).length;
    const med = behaviorLogs.filter((l) => Number(l.intensity) === 3).length;
    const high = behaviorLogs.filter((l) => Number(l.intensity) >= 4).length;

    container.querySelector('#beh-cnt-all').textContent = total;
    container.querySelector('#beh-cnt-low').textContent = low;
    container.querySelector('#beh-cnt-med').textContent = med;
    container.querySelector('#beh-cnt-high').textContent = high;

    container.querySelector('#beh-stat-total').textContent = total;
    container.querySelector('#beh-stat-low').textContent = low;
    container.querySelector('#beh-stat-med').textContent = med;
    container.querySelector('#beh-stat-high').textContent = high;
  }

  function renderLogs() {
    const listArea = container.querySelector('#beh-logs-list');
    const childObj = childrenList.find((c) => c.id === currentChildId);

    let filtered = behaviorLogs;
    if (currentIntensity === 'low') filtered = filtered.filter((l) => Number(l.intensity) <= 2);
    else if (currentIntensity === 'medium') filtered = filtered.filter((l) => Number(l.intensity) === 3);
    else if (currentIntensity === 'high') filtered = filtered.filter((l) => Number(l.intensity) >= 4);

    if (currentType !== 'all') {
      filtered = filtered.filter((l) => (l.behavior_type || '').toUpperCase() === currentType);
    }

    if (filtered.length === 0) {
      const hasFilters = currentIntensity !== 'all' || currentType !== 'all' || currentDate !== '';
      listArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${hasFilters ? '🔍' : '🗒️'}</div>
          <h2>${escapeHtml(hasFilters ? tr('beh_no_match', 'لا توجد نتائج مطابقة', 'No Matching Observations') : tr('beh_empty_title', 'لا توجد ملاحظات سلوكية بعد', 'No Behavior Observations Yet'))}</h2>
          <p>${escapeHtml(hasFilters ? tr('beh_no_match_desc', 'جرّب تغيير التاريخ أو مستوى الشدة لعرض ملاحظات أخرى.', 'Try clearing or adjusting your active date/intensity filters.') : tr('beh_empty_desc', `سجّل أول ملاحظة سلوكية للطفل ${childObj?.name || ''}.`, `Record the first behavioral observation for ${childObj?.name || 'your child'}.`))}</p>
          <button id="btn-empty-new-beh" type="button" class="btn btn-primary">
            <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
            <span>+ ${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
          </button>
        </div>
      `;
      listArea.querySelector('#btn-empty-new-beh')?.addEventListener('click', () => {
        if (!childObj) return;
        openBehaviorLogModal({ child: childObj, onSaved: () => loadLogs() });
      });
      return;
    }

    listArea.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 0.9rem;">
        ${filtered.map((log) => renderBehaviorCard(log)).join('')}
      </div>
    `;

    filtered.forEach((log) => {
      listArea.querySelector(`#beh-view-${log.id}`)?.addEventListener('click', () => {
        openBehaviorDetailModal({
          child: childObj,
          log,
          onEdit: (target) => openBehaviorLogModal({ child: childObj, log: target, onSaved: () => loadLogs() }),
          onDeleted: () => loadLogs(),
        });
      });

      listArea.querySelector(`#beh-edit-${log.id}`)?.addEventListener('click', () => {
        openBehaviorLogModal({ child: childObj, log, onSaved: () => loadLogs() });
      });

      listArea.querySelector(`#beh-del-${log.id}`)?.addEventListener('click', () => {
        confirmDelete(log, async () => {
          const res = await api.deleteBehaviorLog(log.id);
          if (res && res.success) {
            showToast(tr('beh_deleted_ok', 'تم حذف الملاحظة السلوكية.', 'Behavior observation deleted.'), 'success');
            loadLogs();
          } else {
            showToast(res?.error?.message || tr('beh_delete_err', 'تعذر حذف الملاحظة.', 'Failed to delete behavior log.'), 'error');
          }
        });
      });
    });
  }

  function renderBehaviorCard(log) {
    const intensity = Number(log.intensity);
    let badgeClass = 'badge-danger';
    let badgeText = `🔴 ${tr('beh_high_intensity', 'شدة مرتفعة', 'High Intensity')}`;
    if (intensity <= 2) {
      badgeClass = 'badge-success';
      badgeText = `🟢 ${tr('beh_low_intensity', 'شدة منخفضة', 'Low Intensity')}`;
    } else if (intensity === 3) {
      badgeClass = 'badge-warning';
      badgeText = `🟡 ${tr('beh_med_intensity', 'شدة متوسطة', 'Medium Intensity')}`;
    }

    const typeDisplay = formatBehaviorType(log.behavior_type, log.behavior_type_display);

    return `
      <article class="card card-accent-primary" style="padding: 1.2rem; margin-bottom: 0;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.85rem;">
          <div style="flex: 1; min-width: 240px;">
            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 0.4rem;">
              <h3 style="font-size: 1.08rem; font-weight: 700; margin: 0;">${escapeHtml(log.observation)}</h3>
              <span class="badge badge-neutral">🏷️ ${escapeHtml(typeDisplay)}</span>
              <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
            </div>

            <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">
              📅 ${escapeHtml(i18n.formatDateTime(log.timestamp))}
            </div>

            <p style="font-size: 0.92rem; color: var(--text-body); line-height: 1.55; margin-bottom: 0.65rem;">
              ${escapeHtml(log.event_description)}
            </p>

            ${
              log.trigger_description || log.intervention_used
                ? `
              <div style="display: flex; flex-direction: column; gap: 4px; font-size: 0.84rem; background: var(--surface-muted); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm);">
                ${log.trigger_description ? `<div><strong style="color: var(--warning);">${escapeHtml(tr('beh_trigger_label', 'المحفز:', 'Trigger:'))}</strong> ${escapeHtml(log.trigger_description)}</div>` : ''}
                ${log.intervention_used ? `<div><strong style="color: var(--success);">${escapeHtml(tr('beh_calming_label', 'استراتيجية التهدئة:', 'Calming Strategy:'))}</strong> ${escapeHtml(log.intervention_used)}</div>` : ''}
              </div>
            `
                : ''
            }
          </div>

          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button id="beh-view-${log.id}" type="button" class="btn btn-outline btn-sm">👁️ ${escapeHtml(tr('view_details', 'التفاصيل', 'Details'))}</button>
            <button id="beh-edit-${log.id}" type="button" class="btn btn-outline btn-sm">✏️ ${escapeHtml(t('edit'))}</button>
            <button id="beh-del-${log.id}" type="button" class="btn btn-danger-outline btn-sm" aria-label="${escapeHtml(t('delete'))}">🗑️</button>
          </div>
        </div>
      </article>
    `;
  }
}

function confirmDelete(log, onConfirm) {
  const existing = document.getElementById('confirm-beh-del-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'confirm-beh-del-modal';
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 440px;">
      <div class="modal-header">
        <h3 class="modal-title">${escapeHtml(tr('beh_confirm_del_title', 'حذف الملاحظة السلوكية', 'Delete Observation'))}</h3>
        <button type="button" class="modal-close-btn" id="btn-close-confirm-beh" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>
      <div class="modal-body">
        <p style="margin: 0;">${escapeHtml(tr('beh_confirm_del_msg', `هل أنت متأكد من حذف "${log.observation}"؟ لا يمكن التراجع عن هذا الإجراء.`, `Are you sure you want to delete "${log.observation}"? This action cannot be undone.`))}</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="btn-cancel-confirm-beh">${escapeHtml(t('cancel'))}</button>
        <button type="button" class="btn btn-danger" id="btn-accept-confirm-beh">${escapeHtml(t('delete'))}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  const dismiss = attachModalDismiss(overlay);

  overlay.querySelector('#btn-close-confirm-beh').addEventListener('click', dismiss);
  overlay.querySelector('#btn-cancel-confirm-beh').addEventListener('click', dismiss);
  overlay.querySelector('#btn-accept-confirm-beh').addEventListener('click', async () => {
    dismiss();
    await onConfirm();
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
