/**
 * Child Details Component — Developmental Hub for a Child Profile
 * Full bilingual AR/EN UI with New Behavior triggers, sensory profile,
 * assigned activities, and behavior observation logs.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';
import { openActivityAssignModal } from './activityAssignModal.js?v=20261211_v10';
import { openActivityCompleteModal } from './activityCompleteModal.js?v=20261211_v10';
import { openBehaviorLogModal } from './behaviorLogModal.js?v=20261211_v10';
import { openBehaviorDetailModal } from './behaviorDetailModal.js?v=20261211_v10';
import { openSpecialistLinkModal } from './specialistLinkModal.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function renderChildDetailsComponent(container, childId, { onBack, onEdit, onDelete }) {
  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('child_loading_profile', 'جارٍ تحميل ملف الطفل...', 'Loading child profile...'))}</p>
    </div>
  `;

  loadChild();

  async function loadChild() {
    try {
      const res = await api.getChild(childId);
      if (!res.success || !res.data) {
        if (res.status === 404) renderNotFound();
        else if (res.status === 403) renderForbidden();
        else renderError(res.error?.message || tr('child_load_err', 'تعذر تحميل ملف الطفل.', 'Could not load child details.'));
        return;
      }
      renderDetails(res.data);
    } catch (err) {
      renderError(err.message || tr('child_unexpected_err', 'حدث خطأ غير متوقع.', 'An unexpected error occurred.'));
    }
  }

  function renderNotFound() {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <h2>${escapeHtml(tr('child_not_found_title', 'ملف الطفل غير موجود', 'Child Profile Not Found'))}</h2>
        <p>${escapeHtml(tr('child_not_found_desc', 'لم يتم العثور على هذا الملف أو ربما تم حذفه.', 'We could not find this child record or it may have been removed.'))}</p>
        <button id="btn-back-from-404" type="button" class="btn btn-primary">${escapeHtml(t('back'))}</button>
      </div>
    `;
    container.querySelector('#btn-back-from-404')?.addEventListener('click', onBack);
  }

  function renderForbidden() {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔒</div>
        <h2>${escapeHtml(tr('child_forbidden_title', 'الوصول غير مصرح به', 'Access Restricted'))}</h2>
        <p>${escapeHtml(tr('child_forbidden_desc', 'ليس لديك صلاحية لعرض بيانات هذا الطفل.', 'You do not have permission to view this child profile.'))}</p>
        <button id="btn-back-from-403" type="button" class="btn btn-primary">${escapeHtml(t('back'))}</button>
      </div>
    `;
    container.querySelector('#btn-back-from-403')?.addEventListener('click', onBack);
  }

  function renderError(message) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(message)}
        <div style="margin-top: 1rem; display: flex; gap: 8px; flex-wrap: wrap;">
          <button id="btn-retry-child" type="button" class="btn btn-primary btn-sm">${escapeHtml(tr('retry', 'إعادة المحاولة', 'Retry'))}</button>
          <button id="btn-back-from-error" type="button" class="btn btn-outline btn-sm">${escapeHtml(t('back'))}</button>
        </div>
      </div>
    `;
    container.querySelector('#btn-retry-child')?.addEventListener('click', loadChild);
    container.querySelector('#btn-back-from-error')?.addEventListener('click', onBack);
  }

  function renderDetails(child) {
    const isAr = i18n.getLang() === 'ar';
    const arrowBack = isAr ? '→' : '←';
    const arrowForward = isAr ? '←' : '→';
    const ageDisplay = calculateAge(child.date_of_birth);
    const relationshipDisplay = formatRelationship(child.relationship, child.relationship_display);
    const diagDisplay = formatDiagnosisTitle(child.diagnosis_info, child.diagnosis_display);

    let activityLogs = [];
    let currentActivityFilter = 'all';

    let behaviorLogs = [];
    let currentBehaviorIntensity = 'all';
    let currentBehaviorDate = '';

    container.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 0.75rem;">
        <button id="btn-back-to-children" type="button" class="btn btn-outline btn-sm">
          <span aria-hidden="true">${arrowBack}</span> ${escapeHtml(t('back'))} (${escapeHtml(t('nav_children'))})
        </button>
        <div style="font-size: 0.85rem; color: var(--text-muted); font-variant-numeric: tabular-nums;">
          ${escapeHtml(tr('child_id_label', 'معرف الطفل:', 'Child ID:'))} <code>#${child.id}</code> •
          ${escapeHtml(tr('child_registered_on', 'تاريخ التسجيل:', 'Registered on'))} ${escapeHtml(i18n.formatDate(child.created_at))}
        </div>
      </div>

      <section class="child-details-hero">
        <div class="child-details-hero-left">
          <div class="child-details-avatar" aria-hidden="true">
            ${escapeHtml(child.name ? child.name[0].toUpperCase() : '👶')}
          </div>
          <div>
            <h1 style="font-size: 1.75rem; font-weight: 800; color: var(--text-heading); margin-bottom: 0.35rem;">
              ${escapeHtml(child.name)}
            </h1>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span class="badge badge-primary">${escapeHtml(relationshipDisplay)}</span>
              <span style="font-size: 0.9rem; color: var(--text-body); font-weight: 600; font-variant-numeric: tabular-nums;">
                ${escapeHtml(ageDisplay)} (${escapeHtml(tr('child_born_prefix', 'تاريخ الميلاد:', 'Born'))} ${escapeHtml(i18n.formatDate(child.date_of_birth))})
              </span>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button id="btn-assign-activity-hero" type="button" class="btn btn-primary btn-sm">
            <span aria-hidden="true">🎯</span> ${escapeHtml(tr('activity.assign_to_child', 'تعيين نشاط', 'Assign Activity'))}
          </button>
          <button id="btn-log-behavior-hero" type="button" class="btn btn-secondary btn-sm">
            <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
            <span>${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
          </button>
          <a href="#/assistant?child_id=${child.id}" class="btn btn-outline btn-sm">
            <span aria-hidden="true">🤖</span> ${escapeHtml(t('nav_ai_assistant'))}
          </a>
          <a href="#/analytics?child_id=${child.id}" class="btn btn-outline btn-sm">
            <span aria-hidden="true">📈</span> ${escapeHtml(t('nav_analytics'))}
          </a>
          <a href="#/reports?child_id=${child.id}" class="btn btn-outline btn-sm">
            <span aria-hidden="true">📑</span> ${escapeHtml(t('nav_reports'))}
          </a>
          <button id="btn-specialist-links" type="button" class="btn btn-outline btn-sm">
            <span aria-hidden="true">🩺</span> ${escapeHtml(tr('specialist.care_team_btn', 'فريق الرعاية', 'Care Team'))}
          </button>
          <button id="btn-edit-details" type="button" class="btn btn-outline btn-sm">
            ✏️ ${escapeHtml(t('edit'))}
          </button>
          <button id="btn-delete-details" type="button" class="btn btn-danger-outline btn-sm">
            🗑️ ${escapeHtml(t('delete'))}
          </button>
        </div>
      </section>

      <section class="card" style="margin-bottom: 1.75rem;">
        <h2 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 1.15rem; display: flex; align-items: center; gap: 8px;">
          <span aria-hidden="true">📋</span> ${escapeHtml(tr('child_diag_profile_title', 'الملف التشخيصي والنمائي', 'Developmental & Diagnostic Profile'))}
        </h2>

        <div class="responsive-split-grid">
          <div class="profile-field-box">
            <div class="profile-field-title">${escapeHtml(tr('child_asd_classification', 'تصنيف طيف التوحد', 'ASD Diagnostic Classification'))}</div>
            <div class="profile-field-content" style="color: var(--primary);">
              ${escapeHtml(diagDisplay)}
            </div>
            <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px; line-height: 1.5;">
              ${escapeHtml(getDiagnosisDescription(child.diagnosis_info))}
            </div>
          </div>

          <div class="profile-field-box">
            <div class="profile-field-title">${escapeHtml(tr('child_caregiver_link', 'ولي الأمر / مقدم الرعاية', 'Parent / Caregiver Link'))}</div>
            <div class="profile-field-content">
              ${escapeHtml(child.parent_name || tr('role_parent', 'ولي أمر', 'Parent'))}
            </div>
            <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;" dir="ltr">
              ${escapeHtml(child.parent_email || '')}
            </div>
          </div>
        </div>

        <div class="profile-field-box" style="margin-top: 1rem;">
          <div class="profile-field-title">${escapeHtml(tr('child_dev_level', 'ملخص المستوى النمائي', 'Developmental Level Summary'))}</div>
          <div style="font-size: 0.94rem; color: var(--text-body); line-height: 1.65; margin-top: 4px;">
            ${escapeHtml(child.developmental_level || tr('child_no_dev_level', 'لم يُدخل ملخص نمائي بعد.', 'No developmental summary entered yet.'))}
          </div>
        </div>

        <div class="profile-field-box" style="margin-top: 1rem;">
          <div class="profile-field-title">${escapeHtml(tr('child_sensory_notes', 'المحفزات الحسية واستراتيجيات التهدئة', 'Sensory Triggers & Calming Strategies'))}</div>
          <div style="font-size: 0.94rem; color: var(--text-body); line-height: 1.65; margin-top: 4px;">
            ${
              child.sensory_notes
                ? escapeHtml(child.sensory_notes)
                : `<span style="color: var(--text-muted); font-style: italic;">${escapeHtml(tr('child_no_sensory_notes', 'لم تُسجّل محفزات حسية أو تفضيلات محددة بعد.', 'No specific sensory triggers or preferences recorded yet.'))}</span>`
            }
          </div>
        </div>
      </section>

      <!-- Child Activities Section -->
      <section class="card" id="child-activities-section" style="margin-bottom: 1.75rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.15rem;">
          <div>
            <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
              <span aria-hidden="true">🎯</span> ${escapeHtml(tr('child_activities_heading', 'أنشطة الطفل وسجل الإنجاز', 'Child Activities'))}
            </h2>
            <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 0;">
              ${escapeHtml(
                isAr
                  ? `متابعة الأنشطة النمائية وتسجيل الإتمام وتقييم درجات التقدم لـ ${child.name}.`
                  : `Track developmental activities, record completion, and evaluate progress scores for ${child.name}.`
              )}
            </p>
          </div>
          <button id="btn-assign-activity-section" type="button" class="btn btn-primary btn-sm">
            + ${escapeHtml(tr('activity.assign_to_child', 'تعيين نشاط', 'Assign Activity'))}
          </button>
        </div>

        <div id="child-activities-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; margin-bottom: 1.15rem;">
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-total-activities">0</div>
            <div class="stat-mini-label">${escapeHtml(tr('child_stat_total_assigned', 'إجمالي المعينة', 'Total Assigned'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-pending-activities" style="color: var(--warning);">0</div>
            <div class="stat-mini-label">${escapeHtml(tr('child_stat_pending', 'قيد التنفيذ', 'Pending / In Progress'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-completed-activities" style="color: var(--success);">0</div>
            <div class="stat-mini-label">${escapeHtml(tr('child_stat_completed', 'المكتملة', 'Completed'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-avg-score" style="color: var(--primary);">-</div>
            <div class="stat-mini-label">${escapeHtml(tr('child_stat_avg_score', 'متوسط الدرجة', 'Average Score'))}</div>
          </div>
        </div>

        <div class="activity-filter-tabs" style="display: flex; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 1.15rem; flex-wrap: wrap;">
          <button type="button" class="btn-filter-tab active" data-filter="all">
            ${escapeHtml(tr('filter_all_activities', 'جميع الأنشطة', 'All Activities'))} (<span id="count-tab-all">0</span>)
          </button>
          <button type="button" class="btn-filter-tab" data-filter="pending">
            ⏳ ${escapeHtml(tr('filter_pending', 'قيد التنفيذ', 'Pending'))} (<span id="count-tab-pending">0</span>)
          </button>
          <button type="button" class="btn-filter-tab" data-filter="completed">
            ✅ ${escapeHtml(tr('filter_completed', 'مكتملة', 'Completed'))} (<span id="count-tab-completed">0</span>)
          </button>
        </div>

        <div id="child-activities-list-container">
          <div class="loading-placeholder" style="padding: 1.5rem;">
            <span class="spinner-inline" aria-hidden="true"></span>
            <span>${escapeHtml(tr('child_loading_activities', 'جارٍ تحميل الأنشطة...', 'Loading activities...'))}</span>
          </div>
        </div>
      </section>

      <!-- Child Behavior Observations Section -->
      <section class="card" id="child-behavior-section" style="margin-bottom: 1.75rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.15rem;">
          <div>
            <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
              <span aria-hidden="true">📊</span> ${escapeHtml(tr('child_behavior_heading', 'سجل الملاحظات السلوكية', 'Behavior Observations'))}
            </h2>
            <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 0;">
              ${escapeHtml(
                isAr
                  ? `توثيق الملاحظات السلوكية، المحفزات الحسية، مستوى الشدة، واستراتيجيات التهدئة لـ ${child.name}.`
                  : `Record behavioral observations, sensory triggers, intensity levels, and calming strategies for ${child.name}.`
              )}
            </p>
          </div>
          <button id="btn-record-behavior-section" type="button" class="btn btn-primary btn-sm">
            <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
            <span>+ ${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
          </button>
        </div>

        <div id="child-behavior-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; margin-bottom: 1.15rem;">
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-total-behaviors">0</div>
            <div class="stat-mini-label">${escapeHtml(tr('beh_total_obs', 'إجمالي الملاحظات', 'Total Observations'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-low-behaviors" style="color: var(--success);">0</div>
            <div class="stat-mini-label">🟢 ${escapeHtml(tr('beh_low_intensity', 'شدة منخفضة', 'Low Intensity'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-medium-behaviors" style="color: var(--warning);">0</div>
            <div class="stat-mini-label">🟡 ${escapeHtml(tr('beh_med_intensity', 'شدة متوسطة', 'Medium Intensity'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-high-behaviors" style="color: var(--danger);">0</div>
            <div class="stat-mini-label">🔴 ${escapeHtml(tr('beh_high_intensity', 'شدة مرتفعة', 'High Intensity'))}</div>
          </div>
          <div class="stat-mini-card">
            <div class="stat-mini-val" id="stat-latest-behavior-date" style="font-size: 0.9rem; color: var(--primary); padding-top: 4px;">-</div>
            <div class="stat-mini-label">${escapeHtml(tr('beh_latest_date', 'آخر تسجيل', 'Latest Date'))}</div>
          </div>
        </div>

        <div class="behavior-filter-bar" style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem; margin-bottom: 1.15rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.85rem;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-body);">${escapeHtml(tr('beh_intensity_label', 'الشدة:', 'Intensity:'))}</span>
            <div class="behavior-intensity-tabs" style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button type="button" class="btn-filter-tab active btn-behavior-intensity-tab" data-intensity="all">
                ${escapeHtml(tr('all', 'الكل', 'All'))} (<span id="count-behavior-tab-all">0</span>)
              </button>
              <button type="button" class="btn-filter-tab btn-behavior-intensity-tab" data-intensity="low">
                🟢 ${escapeHtml(tr('beh_low', 'منخفضة', 'Low'))} (<span id="count-behavior-tab-low">0</span>)
              </button>
              <button type="button" class="btn-filter-tab btn-behavior-intensity-tab" data-intensity="medium">
                🟡 ${escapeHtml(tr('beh_medium', 'متوسطة', 'Medium'))} (<span id="count-behavior-tab-medium">0</span>)
              </button>
              <button type="button" class="btn-filter-tab btn-behavior-intensity-tab" data-intensity="high">
                🔴 ${escapeHtml(tr('beh_high', 'مرتفعة', 'High'))} (<span id="count-behavior-tab-high">0</span>)
              </button>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <label for="filter-behavior-date" style="font-size: 0.85rem; font-weight: 700; color: var(--text-body); margin: 0;">${escapeHtml(tr('beh_filter_date', 'التاريخ:', 'Filter Date:'))}</label>
            <input type="date" id="filter-behavior-date" class="form-input" style="padding: 5px 10px; font-size: 0.85rem; width: auto;" />
            <button type="button" id="btn-clear-behavior-filters" class="btn btn-outline btn-sm">${escapeHtml(tr('reset', 'إعادة ضبط', 'Reset'))}</button>
          </div>
        </div>

        <div id="child-behavior-list-container">
          <div class="loading-placeholder" style="padding: 1.5rem;">
            <span class="spinner-inline" aria-hidden="true"></span>
            <span>${escapeHtml(tr('beh_loading_obs', 'جارٍ تحميل الملاحظات السلوكية...', 'Loading behavioral observations...'))}</span>
          </div>
        </div>
      </section>

      <!-- Child Integrated Hub Modules -->
      <section>
        <div style="margin-bottom: 1rem;">
          <h2 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 4px;">
            ${escapeHtml(tr('child_hub_title', 'مركز الطفل — الوحدات المتكاملة', 'Child Hub — Integrated Platform Modules'))}
          </h2>
          <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 0;">
            ${escapeHtml(tr('child_hub_sub', 'يربط هذا الملف بين الأنشطة وسجل السلوك والتحليلات والتقارير والمستشار الذكي.', 'This profile connects activities, behavior logs, analytics, reports, and AI support.'))}
          </p>
        </div>

        <div class="future-modules-grid">
          <div class="future-module-card card-accent-primary">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">🎯</span>
              <span class="badge badge-success">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(t('nav_activities'))}</h3>
            <p>${escapeHtml(isAr ? `ربط ${child.name} بالأنشطة الحسية والاجتماعية وتوثيق الدرجات.` : `Connect ${child.name} with sensory, social, and communication activities.`)}</p>
            <button id="btn-jump-to-activities" type="button" class="btn btn-outline btn-sm">
              ↑ ${escapeHtml(tr('child_jump_acts', 'عرض قسم الأنشطة', 'View Activities Section'))}
            </button>
          </div>

          <div class="future-module-card card-accent-teal">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">📊</span>
              <span class="badge badge-primary">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</h3>
            <p>${escapeHtml(isAr ? `توثيق المحفزات، مستوى الشدة، واستراتيجيات التهدئة لـ ${child.name}.` : `Log sensory triggers, monitor intensity, and record calming strategies.`)}</p>
            <button id="btn-jump-to-behavior" type="button" class="btn btn-outline btn-sm">
              ↑ ${escapeHtml(tr('child_jump_beh', 'عرض قسم السلوك', 'View Behavior Section'))}
            </button>
          </div>

          <div class="future-module-card card-accent-primary">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">📈</span>
              <span class="badge badge-primary">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(t('nav_analytics'))}</h3>
            <p>${escapeHtml(isAr ? `تحليلات إحصائية توضح نسب الإتقان ومسارات الاستقرار السلوكي لـ ${child.name}.` : `Visual analytics displaying activity mastery scores and behavioral trends.`)}</p>
            <a href="#/analytics?child_id=${child.id}" class="btn btn-primary btn-sm">
              📈 ${escapeHtml(t('nav_analytics'))} ${arrowForward}
            </a>
          </div>

          <div class="future-module-card card-accent-teal">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">📄</span>
              <span class="badge badge-success">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(t('nav_reports'))}</h3>
            <p>${escapeHtml(isAr ? `إصدار وطباعة ملخصات التقدم لمشاركتها مع الأخصائيين والمدرسة.` : `Generate and print clinical and school progress summaries.`)}</p>
            <a href="#/reports?child_id=${child.id}" class="btn btn-primary btn-sm">
              📑 ${escapeHtml(t('nav_reports'))} ${arrowForward}
            </a>
          </div>

          <div class="future-module-card card-accent-primary">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">🤖</span>
              <span class="badge badge-primary">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(t('nav_ai_assistant'))}</h3>
            <p>${escapeHtml(isAr ? `استشارات تربوية مخصصة تراعي عمر ${child.name} واحتياجاته الحسية.` : `Empathetic guidance tailored to age, sensory profile, and recent behaviors.`)}</p>
            <a href="#/assistant?child_id=${child.id}" class="btn btn-primary btn-sm">
              ✨ ${escapeHtml(t('nav_ai_assistant'))} ${arrowForward}
            </a>
          </div>

          <div class="future-module-card card-accent-teal">
            <div class="future-module-header">
              <span style="font-size: 1.4rem;" aria-hidden="true">🩺</span>
              <span class="badge badge-neutral">${escapeHtml(tr('active', 'مفعل', 'Active'))}</span>
            </div>
            <h3>${escapeHtml(tr('specialist.care_team_btn', 'فريق الرعاية والمختصين', 'Care Team & Specialists'))}</h3>
            <p>${escapeHtml(isAr ? `إدارة وتفويض الأطباء ومعالجي النطق لمتابعة ملف ${child.name}.` : `Authorize and manage pediatricians and therapists monitoring progress.`)}</p>
            <button id="btn-hub-specialist-links" type="button" class="btn btn-secondary btn-sm">
              🩺 ${escapeHtml(tr('specialist.care_team_btn', 'فريق الرعاية', 'Care Team'))} ${arrowForward}
            </button>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-back-to-children').addEventListener('click', onBack);
    container.querySelector('#btn-edit-details').addEventListener('click', () => {
      if (onEdit) onEdit(child, (updatedChild) => renderDetails(updatedChild));
    });
    container.querySelector('#btn-delete-details').addEventListener('click', () => {
      if (onDelete) onDelete(child);
    });

    const openCareTeamModal = () => {
      openSpecialistLinkModal({
        child,
        onUpdated: () => showToast(tr('care_team_updated', 'تم تحديث صلاحيات فريق الرعاية.', 'Care team authorizations updated.'), 'success'),
      });
    };
    container.querySelector('#btn-specialist-links')?.addEventListener('click', openCareTeamModal);
    container.querySelector('#btn-hub-specialist-links')?.addEventListener('click', openCareTeamModal);

    container.querySelector('#btn-jump-to-activities')?.addEventListener('click', () => {
      container.querySelector('#child-activities-section')?.scrollIntoView({ behavior: 'smooth' });
    });
    container.querySelector('#btn-jump-to-behavior')?.addEventListener('click', () => {
      container.querySelector('#child-behavior-section')?.scrollIntoView({ behavior: 'smooth' });
    });

    const openAssign = () => {
      openActivityAssignModal({
        child,
        onAssigned: () => loadActivities(),
      });
    };
    container.querySelector('#btn-assign-activity-hero').addEventListener('click', openAssign);
    container.querySelector('#btn-assign-activity-section').addEventListener('click', openAssign);

    const activityTabButtons = container.querySelectorAll('#child-activities-section .btn-filter-tab');
    activityTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activityTabButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentActivityFilter = btn.getAttribute('data-filter');
        renderActivitiesList();
      });
    });

    const openLogBehavior = (logToEdit = null) => {
      openBehaviorLogModal({
        child,
        log: logToEdit,
        onSaved: () => loadBehaviors(),
      });
    };
    container.querySelector('#btn-log-behavior-hero').addEventListener('click', () => openLogBehavior());
    container.querySelector('#btn-record-behavior-section').addEventListener('click', () => openLogBehavior());

    const behaviorIntensityButtons = container.querySelectorAll('.btn-behavior-intensity-tab');
    behaviorIntensityButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        behaviorIntensityButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentBehaviorIntensity = btn.getAttribute('data-intensity');
        renderBehaviorsList();
      });
    });

    const behaviorDateInput = container.querySelector('#filter-behavior-date');
    behaviorDateInput.addEventListener('change', () => {
      currentBehaviorDate = behaviorDateInput.value;
      renderBehaviorsList();
    });

    container.querySelector('#btn-clear-behavior-filters').addEventListener('click', () => {
      currentBehaviorIntensity = 'all';
      currentBehaviorDate = '';
      behaviorDateInput.value = '';
      behaviorIntensityButtons.forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-intensity') === 'all');
      });
      renderBehaviorsList();
    });

    loadActivities();
    loadBehaviors();

    async function loadActivities() {
      const listContainer = container.querySelector('#child-activities-list-container');
      try {
        const res = await api.getChildActivities(child.id);
        if (res.success && Array.isArray(res.data)) {
          activityLogs = res.data;
          updateActivityStats(activityLogs);
          renderActivitiesList();
        } else {
          listContainer.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('child_act_load_err', 'تعذر تحميل الأنشطة.', 'Failed to load activities.'))}</div>`;
        }
      } catch (err) {
        listContainer.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('child_act_load_err', 'تعذر تحميل أنشطة الطفل.', 'Error loading child activities.'))}</div>`;
      }
    }

    function updateActivityStats(items) {
      const total = items.length;
      const completed = items.filter((item) => item.completion_status).length;
      const pending = total - completed;
      const scored = items.filter((item) => item.completion_status && item.score !== null && item.score !== undefined);
      const avgScoreDisplay = scored.length > 0
        ? `${Math.round(scored.reduce((sum, item) => sum + Number(item.score), 0) / scored.length)}%`
        : '-';

      container.querySelector('#stat-total-activities').textContent = total;
      container.querySelector('#stat-pending-activities').textContent = pending;
      container.querySelector('#stat-completed-activities').textContent = completed;
      container.querySelector('#stat-avg-score').textContent = avgScoreDisplay;
      container.querySelector('#count-tab-all').textContent = total;
      container.querySelector('#count-tab-pending').textContent = pending;
      container.querySelector('#count-tab-completed').textContent = completed;
    }

    function renderActivitiesList() {
      const listContainer = container.querySelector('#child-activities-list-container');
      let filtered = activityLogs;
      if (currentActivityFilter === 'pending') filtered = activityLogs.filter((l) => !l.completion_status);
      else if (currentActivityFilter === 'completed') filtered = activityLogs.filter((l) => l.completion_status);

      if (filtered.length === 0) {
        const emptyMsg =
          currentActivityFilter === 'all'
            ? tr('child_no_acts_yet', `لم تُعيَّن أي أنشطة لـ ${child.name} بعد.`, `No activities have been assigned to ${child.name} yet.`)
            : tr('child_no_acts_filter', 'لا توجد أنشطة مطابقة لهذا التصنيف.', 'No activities match the selected filter.');

        listContainer.innerHTML = `
          <div style="text-align: center; padding: 2rem; background: var(--surface-muted); border: 1px dashed var(--border); border-radius: var(--radius-md);">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;" aria-hidden="true">🎨</div>
            <p style="color: var(--text-muted); font-size: 0.94rem; margin-bottom: 1rem;">${escapeHtml(emptyMsg)}</p>
            <button id="btn-assign-empty" type="button" class="btn btn-primary btn-sm">
              🎯 ${escapeHtml(tr('child_assign_first', 'تعيين أول نشاط', 'Assign First Activity'))}
            </button>
          </div>
        `;
        listContainer.querySelector('#btn-assign-empty')?.addEventListener('click', openAssign);
        return;
      }

      listContainer.innerHTML = `<div style="display: flex; flex-direction: column; gap: 0.85rem;">${filtered.map(renderActivityLogCard).join('')}</div>`;

      filtered.forEach((log) => {
        listContainer.querySelector(`#btn-complete-log-${log.id}`)?.addEventListener('click', () => {
          openActivityCompleteModal({ activityLog: log, onCompleted: () => loadActivities() });
        });
        listContainer.querySelector(`#btn-edit-complete-log-${log.id}`)?.addEventListener('click', () => {
          openActivityCompleteModal({ activityLog: log, onCompleted: () => loadActivities() });
        });
      });
    }

    function renderActivityLogCard(log) {
      const isCompleted = Boolean(log.completion_status);
      const icon = log.activity_icon || '🧩';
      const categoryDisplay = log.activity_category_display || log.activity_category || tr('cat_dev', 'نمائي', 'Developmental');
      const difficultyDisplay = log.activity_difficulty_display || log.activity_difficulty || tr('diff_beginner', 'مبتدئ', 'Beginner');

      return `
        <div class="card ${isCompleted ? 'card-accent-teal' : ''}" style="padding: 1.15rem; margin-bottom: 0;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem;">
            <div style="display: flex; gap: 0.85rem; align-items: flex-start; flex: 1; min-width: 240px;">
              <div style="font-size: 1.85rem; line-height: 1; padding-top: 2px;" aria-hidden="true">${escapeHtml(icon)}</div>
              <div style="flex: 1;">
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 4px;">
                  <h3 style="font-size: 1.05rem; font-weight: 700; margin: 0;">
                    <a href="#/activities/${log.activity_id}" style="color: var(--text-heading);">${escapeHtml(log.activity_title)}</a>
                  </h3>
                  <span class="badge badge-neutral">${escapeHtml(categoryDisplay)}</span>
                  <span class="badge badge-neutral">${escapeHtml(difficultyDisplay)}</span>
                </div>

                <div style="display: flex; align-items: center; gap: 10px; font-size: 0.8rem; color: var(--text-muted); flex-wrap: wrap;">
                  <span>📅 ${escapeHtml(tr('act_assigned_date', 'التعيين:', 'Assigned:'))} ${escapeHtml(i18n.formatDate(log.assigned_at))}</span>
                  ${isCompleted && log.completed_at ? `<span>✅ ${escapeHtml(tr('act_completed_date', 'الإتمام:', 'Completed:'))} ${escapeHtml(i18n.formatDate(log.completed_at))}</span>` : ''}
                  ${log.assigned_by_name ? `<span>👤 ${escapeHtml(log.assigned_by_name)}</span>` : ''}
                </div>

                ${
                  log.notes
                    ? `
                  <div style="margin-top: 8px; font-size: 0.85rem; color: var(--text-body); background: var(--surface-muted); border-radius: var(--radius-sm); padding: 0.55rem 0.85rem; border-inline-start: 3px solid var(--primary);">
                    <strong>${escapeHtml(tr('act_notes_prefix', 'الملاحظات:', 'Notes:'))}</strong> ${escapeHtml(log.notes)}
                  </div>
                `
                    : ''
                }
              </div>
            </div>

            <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                ${
                  isCompleted
                    ? `
                  <span class="badge badge-success">✅ ${escapeHtml(tr('filter_completed', 'مكتمل', 'Completed'))}</span>
                  ${
                    log.score !== null && log.score !== undefined
                      ? `<span class="badge badge-primary" style="font-variant-numeric: tabular-nums;">${escapeHtml(tr('act_score_short', 'الدرجة:', 'Score:'))} ${log.score}%</span>`
                      : ''
                  }
                `
                    : `<span class="badge badge-warning">⏳ ${escapeHtml(tr('act_status_assigned', 'مُعيّن', 'Assigned'))}</span>`
                }
              </div>

              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <a href="#/activities/${log.activity_id}" class="btn btn-outline btn-sm">
                  👁️ ${escapeHtml(tr('view_details', 'التفاصيل', 'Details'))}
                </a>
                ${
                  !isCompleted
                    ? `<button id="btn-complete-log-${log.id}" type="button" class="btn btn-secondary btn-sm">✅ ${escapeHtml(tr('act_mark_done_btn', 'إتمام', 'Mark Completed'))}</button>`
                    : `<button id="btn-edit-complete-log-${log.id}" type="button" class="btn btn-outline btn-sm">✏️ ${escapeHtml(tr('act_update_score_btn', 'تحديث الدرجة', 'Update Score'))}</button>`
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }

    async function loadBehaviors() {
      const listContainer = container.querySelector('#child-behavior-list-container');
      try {
        const res = await api.getChildBehaviorLogs(child.id);
        if (res.success && Array.isArray(res.data)) {
          behaviorLogs = res.data;
          updateBehaviorStats(behaviorLogs);
          renderBehaviorsList();
        } else {
          listContainer.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('beh_load_err', 'تعذر تحميل السجلات السلوكية.', 'Failed to load behavior logs.'))}</div>`;
        }
      } catch (err) {
        listContainer.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('beh_load_err', 'تعذر تحميل الملاحظات السلوكية.', 'Error loading behavior observations.'))}</div>`;
      }
    }

    function updateBehaviorStats(items) {
      const total = items.length;
      const lowCount = items.filter((l) => Number(l.intensity) <= 2).length;
      const medCount = items.filter((l) => Number(l.intensity) === 3).length;
      const highCount = items.filter((l) => Number(l.intensity) >= 4).length;

      let latestDateDisplay = '-';
      if (items.length > 0 && items[0].timestamp) {
        latestDateDisplay = i18n.formatDate(items[0].timestamp);
      }

      container.querySelector('#stat-total-behaviors').textContent = total;
      container.querySelector('#stat-low-behaviors').textContent = lowCount;
      container.querySelector('#stat-medium-behaviors').textContent = medCount;
      container.querySelector('#stat-high-behaviors').textContent = highCount;
      container.querySelector('#stat-latest-behavior-date').textContent = latestDateDisplay;

      container.querySelector('#count-behavior-tab-all').textContent = total;
      container.querySelector('#count-behavior-tab-low').textContent = lowCount;
      container.querySelector('#count-behavior-tab-medium').textContent = medCount;
      container.querySelector('#count-behavior-tab-high').textContent = highCount;
    }

    function renderBehaviorsList() {
      const listContainer = container.querySelector('#child-behavior-list-container');
      let filtered = behaviorLogs;

      if (currentBehaviorIntensity === 'low') filtered = filtered.filter((l) => Number(l.intensity) <= 2);
      else if (currentBehaviorIntensity === 'medium') filtered = filtered.filter((l) => Number(l.intensity) === 3);
      else if (currentBehaviorIntensity === 'high') filtered = filtered.filter((l) => Number(l.intensity) >= 4);

      if (currentBehaviorDate) {
        filtered = filtered.filter((l) => {
          if (!l.timestamp) return false;
          const d = new Date(l.timestamp);
          const localStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          return localStr === currentBehaviorDate;
        });
      }

      if (filtered.length === 0) {
        const isFiltered = currentBehaviorIntensity !== 'all' || currentBehaviorDate !== '';
        listContainer.innerHTML = `
          <div style="text-align: center; padding: 2rem; background: var(--surface-muted); border: 1px dashed var(--border); border-radius: var(--radius-md);">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;" aria-hidden="true">${isFiltered ? '🔍' : '🗒️'}</div>
            <p style="color: var(--text-muted); font-size: 0.94rem; margin-bottom: 1rem;">
              ${escapeHtml(
                isFiltered
                  ? tr('beh_no_match', 'لا توجد ملاحظات مطابقة للتصفية المحددة.', 'No behavior observations match your selected filters.')
                  : tr('beh_empty_child', `لم تُسجّل أي ملاحظات سلوكية لـ ${child.name} بعد.`, `No behavioral observations have been recorded for ${child.name} yet.`)
              )}
            </p>
            ${
              isFiltered
                ? `<button id="btn-reset-filters-empty" type="button" class="btn btn-outline btn-sm">${escapeHtml(tr('reset_filters', 'إعادة ضبط الفلاتر', 'Clear Filters'))}</button>`
                : `<button id="btn-record-behavior-empty" type="button" class="btn btn-primary btn-sm">
                     <span class="badge-new">${escapeHtml(tr('new_badge', 'جديد', 'New'))}</span>
                     <span>+ ${escapeHtml(tr('new_behavior', 'سلوك جديد', 'New Behavior'))}</span>
                   </button>`
            }
          </div>
        `;

        listContainer.querySelector('#btn-record-behavior-empty')?.addEventListener('click', () => openLogBehavior());
        listContainer.querySelector('#btn-reset-filters-empty')?.addEventListener('click', () => {
          currentBehaviorIntensity = 'all';
          currentBehaviorDate = '';
          behaviorDateInput.value = '';
          behaviorIntensityButtons.forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-intensity') === 'all');
          });
          renderBehaviorsList();
        });
        return;
      }

      listContainer.innerHTML = `<div style="display: flex; flex-direction: column; gap: 0.85rem;">${filtered.map(renderBehaviorCard).join('')}</div>`;

      filtered.forEach((log) => {
        listContainer.querySelector(`#btn-view-behavior-${log.id}`)?.addEventListener('click', () => {
          openBehaviorDetailModal({
            child,
            log,
            onEdit: (targetLog) => openLogBehavior(targetLog),
            onDeleted: () => loadBehaviors(),
          });
        });

        listContainer.querySelector(`#btn-edit-behavior-${log.id}`)?.addEventListener('click', () => {
          openLogBehavior(log);
        });

        listContainer.querySelector(`#btn-delete-behavior-${log.id}`)?.addEventListener('click', () => {
          confirmDeleteBehavior(log, async () => {
            const res = await api.deleteBehaviorLog(log.id);
            if (res && res.success) {
              showToast(tr('beh_deleted_ok', 'تم حذف الملاحظة السلوكية.', 'Behavior observation deleted.'), 'success');
              loadBehaviors();
            } else {
              showToast(res?.error?.message || tr('beh_delete_err', 'تعذر حذف الملاحظة.', 'Failed to delete behavior observation.'), 'error');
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
        <div class="card" style="padding: 1.15rem; margin-bottom: 0;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem;">
            <div style="flex: 1; min-width: 240px;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
                <h3 style="font-size: 1.05rem; font-weight: 700; margin: 0;">${escapeHtml(log.observation)}</h3>
                <span class="badge badge-neutral">🏷️ ${escapeHtml(typeDisplay)}</span>
                <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
              </div>

              <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 6px;">
                📅 ${escapeHtml(i18n.formatDateTime(log.timestamp))}
              </div>

              <p style="font-size: 0.9rem; color: var(--text-body); line-height: 1.55; margin-bottom: 8px;">
                ${escapeHtml(log.event_description)}
              </p>

              ${
                log.trigger_description || log.intervention_used
                  ? `
                <div style="display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem;">
                  ${log.trigger_description ? `<div style="color: var(--text-body);"><strong style="color: var(--warning);">${escapeHtml(tr('beh_trigger_label', 'المحفز:', 'Trigger:'))}</strong> ${escapeHtml(log.trigger_description)}</div>` : ''}
                  ${log.intervention_used ? `<div style="color: var(--text-body);"><strong style="color: var(--success);">${escapeHtml(tr('beh_calming_label', 'استراتيجية التهدئة:', 'Calming Strategy:'))}</strong> ${escapeHtml(log.intervention_used)}</div>` : ''}
                </div>
              `
                  : ''
              }
            </div>

            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button id="btn-view-behavior-${log.id}" type="button" class="btn btn-outline btn-sm">
                👁️ ${escapeHtml(tr('view_details', 'التفاصيل', 'Details'))}
              </button>
              <button id="btn-edit-behavior-${log.id}" type="button" class="btn btn-outline btn-sm">
                ✏️ ${escapeHtml(t('edit'))}
              </button>
              <button id="btn-delete-behavior-${log.id}" type="button" class="btn btn-danger-outline btn-sm" aria-label="${escapeHtml(t('delete'))}">
                🗑️
              </button>
            </div>
          </div>
        </div>
      `;
    }
  }
}

function confirmDeleteBehavior(log, onConfirm) {
  const existing = document.getElementById('confirm-delete-behavior-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'confirm-delete-behavior-modal';
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 440px;">
      <div class="modal-header">
        <h3 class="modal-title">${escapeHtml(tr('beh_confirm_del_title', 'تأكيد حذف الملاحظة', 'Delete Behavior Observation'))}</h3>
        <button type="button" class="modal-close-btn" id="btn-close-del-beh" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>
      <div class="modal-body">
        <p style="margin: 0;">
          ${escapeHtml(tr('beh_confirm_del_msg', `هل أنت متأكد من حذف "${log.observation}"؟ لا يمكن التراجع عن هذا الإجراء.`, `Are you sure you want to delete "${log.observation}"? This action cannot be undone.`))}
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="btn-cancel-del-beh">${escapeHtml(t('cancel'))}</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-del-beh">${escapeHtml(t('delete'))}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  const dismiss = attachModalDismiss(overlay);

  overlay.querySelector('#btn-close-del-beh').addEventListener('click', dismiss);
  overlay.querySelector('#btn-cancel-del-beh').addEventListener('click', dismiss);
  overlay.querySelector('#btn-confirm-del-beh').addEventListener('click', async () => {
    dismiss();
    await onConfirm();
  });
}

function calculateAge(dobStr) {
  if (!dobStr) return '';
  const dob = new Date(dobStr);
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const isAr = i18n.getLang() === 'ar';
  if (years < 1) {
    return isAr ? `${months} شهر` : `${months} months old`;
  }
  return isAr ? `${years} سنوات` : `${years} years old`;
}

function formatRelationship(rel, fallbackDisplay) {
  const isAr = i18n.getLang() === 'ar';
  const code = (rel || '').toUpperCase();
  if (isAr) {
    const arMap = {
      MOTHER: 'الأم',
      FATHER: 'الأب',
      GUARDIAN: 'الوصي القانوني',
      OTHER: 'مقدم رعاية',
    };
    return arMap[code] || fallbackDisplay || 'ولي أمر';
  }
  if (fallbackDisplay) return fallbackDisplay;
  const enMap = {
    MOTHER: 'Mother',
    FATHER: 'Father',
    GUARDIAN: 'Legal Guardian',
    OTHER: 'Caregiver',
  };
  return enMap[code] || rel || 'Parent';
}

function formatBehaviorType(type, fallbackDisplay) {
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

function formatDiagnosisTitle(key, fallbackDisplay) {
  const isAr = i18n.getLang() === 'ar';
  const code = (key || '').toUpperCase();
  if (isAr) {
    const arMap = {
      LEVEL_1: 'المستوى 1 — يتطلب دعماً',
      LEVEL_2: 'المستوى 2 — يتطلب دعماً متوسطاً ومستمراً',
      LEVEL_3: 'المستوى 3 — يتطلب دعماً مكثفاً جداً',
      EVALUATION: 'قيد التقييم التشخيصي',
    };
    return arMap[code] || fallbackDisplay || key || 'طيف التوحد';
  }
  return fallbackDisplay || key || 'ASD Spectrum';
}

function getDiagnosisDescription(key) {
  const isAr = i18n.getLang() === 'ar';
  switch ((key || '').toUpperCase()) {
    case 'LEVEL_1':
      return isAr
        ? 'صعوبات ملحوظة في التواصل الاجتماعي والانتقال بين الأنشطة دون وجود دعم مهيأ.'
        : 'Without support in place, deficits in social communication cause noticeable impairments and difficulty switching activities.';
    case 'LEVEL_2':
      return isAr
        ? 'تحديات واضحة في التواصل اللفظي وغير اللفظي مع صعوبة في التكيف مع تغيّر الروتين.'
        : 'Marked deficits in verbal and nonverbal social communication with inflexibility of behavior and difficulty coping with change.';
    case 'LEVEL_3':
      return isAr
        ? 'حاجة إلى دعم مكثف ومستمر في مهارات التواصل اليومي والتكيف السلوكي والحسي.'
        : 'Requires very substantial support due to severe social communication challenges and high sensitivity to routine changes.';
    case 'EVALUATION':
      return isAr
        ? 'التقييم الأولي والملاحظة السريرية قيد الاستكمال لدى الفريق المختص.'
        : 'Initial assessment and clinical evaluation currently underway by licensed pediatric specialists.';
    default:
      return isAr ? 'ملف تشخيصي مسجل من قِبل مقدم الرعاية.' : 'ASD diagnostic spectrum profile recorded by caregiver.';
  }
}
