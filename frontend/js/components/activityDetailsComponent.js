/**
 * Activity Details Component — Guided Therapeutic Exercise View
 * Full bilingual AR/EN support with clean sensory-friendly card layout
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast } from '../ui.js?v=20261211_v10';
import { openActivityAssignModal } from './activityAssignModal.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

function getCategoryLabel(act) {
  if (!act) return '';
  if (i18n.getLang() === 'ar') {
    const arMap = {
      SOCIAL_SKILLS: 'المهارات الاجتماعية',
      COMMUNICATION: 'التواصل',
      SENSORY: 'التكامل الحسي',
      EMOTIONAL: 'التنظيم العاطفي',
      COGNITIVE: 'الإدراكية',
      MOTOR_SKILLS: 'المهارات الحركية',
      DAILY_LIVING: 'المهارات اليومية',
    };
    return act.category_ar || arMap[act.category] || act.category_display || act.category || '';
  }
  return act.category_display || act.category || '';
}

function getDifficultyLabel(act) {
  if (!act) return '';
  if (i18n.getLang() === 'ar') {
    const arMap = {
      EASY: 'سهل',
      MEDIUM: 'متوسط',
      HARD: 'متقدم',
      BEGINNER: 'مبتدئ',
      INTERMEDIATE: 'متوسط',
      ADVANCED: 'متقدم',
    };
    return act.difficulty_ar || arMap[(act.difficulty || '').toUpperCase()] || act.difficulty_display || act.difficulty || '';
  }
  return act.difficulty_display || act.difficulty || '';
}

export async function renderActivityDetailsComponent(container, activityId, { onBack = null } = {}) {
  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('act_loading_details', 'جارٍ تحميل تفاصيل النشاط...', 'Loading activity details...'))}</p>
    </div>
  `;

  try {
    const res = await api.getActivity(activityId);
    if (!res.success || !res.data) {
      container.innerHTML = `
        <div class="alert alert-error">
          <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(res.error?.message || tr('act_not_found', 'النشاط غير موجود.', 'Activity not found.'))}
          <div style="margin-top: 1rem;">
            <a href="#/activities" class="btn btn-outline">${escapeHtml(tr('act_back_catalog', 'العودة إلى مكتبة الأنشطة', 'Back to Activities Catalog'))}</a>
          </div>
        </div>
      `;
      return;
    }

    const act = res.data;
    const isAr = i18n.getLang() === 'ar';
    const catLabel = getCategoryLabel(act);
    const diffLabel = getDifficultyLabel(act);
    const diff = (act.difficulty || '').toUpperCase();
    const diffBadgeClass = diff === 'HARD' || diff === 'ADVANCED'
      ? 'badge-danger'
      : diff === 'MEDIUM' || diff === 'INTERMEDIATE'
        ? 'badge-warning'
        : 'badge-success';

    container.innerHTML = `
      <div class="page-header" style="margin-bottom: 1.5rem;">
        <div class="page-header-meta">
          <button id="btn-back-to-activities" type="button" class="btn btn-outline btn-sm" style="margin-bottom: 0.75rem;">
            <span>${isAr ? '→' : '←'}</span> ${escapeHtml(tr('act_back_catalog', 'العودة إلى مكتبة الأنشطة', 'Back to Activities Catalog'))}
          </button>
          <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div class="stat-icon" style="width: 60px; height: 60px; font-size: 2rem; border-radius: 16px;" aria-hidden="true">
              ${escapeHtml(act.icon || '🌟')}
            </div>
            <div>
              <h1 style="margin: 0 0 0.35rem 0;">${escapeHtml(act.title)}</h1>
              <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
                <span class="badge badge-primary">${escapeHtml(catLabel)}</span>
                <span class="badge ${diffBadgeClass}">${escapeHtml(diffLabel)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="page-header-actions">
          <button id="btn-assign-activity-detail" type="button" class="btn btn-primary btn-lg">
            <span aria-hidden="true">🎯</span> ${escapeHtml(tr('act_assign_child_btn', 'تعيين النشاط لطفل', 'Assign Activity to Child'))}
          </button>
        </div>
      </div>

      <div id="activity-detail-alert" aria-live="polite" style="margin-bottom: 1rem;"></div>

      <div class="card card-accent-teal" style="padding: 1.75rem;">
        <section style="margin-bottom: 1.75rem;">
          <h2 style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.65rem;">
            ${escapeHtml(tr('act_desc_heading', 'وصف النشاط وإرشادات التنفيذ', 'Description & Instructions'))}
          </h2>
          <p style="font-size: 0.98rem; color: var(--text-body); line-height: 1.75; white-space: pre-line; margin: 0;">
            ${escapeHtml(act.description || '')}
          </p>
        </section>

        ${
          act.learning_objectives
            ? `
          <section style="margin-bottom: 1.75rem; background: var(--surface-muted); padding: 1.15rem 1.25rem; border-radius: var(--radius-md); border-inline-start: 4px solid var(--primary);">
            <h2 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 0.45rem; color: var(--primary);">
              <span aria-hidden="true">🎓</span> ${escapeHtml(tr('act_obj_heading', 'الأهداف التعليمية والنمائية', 'Learning Objectives'))}
            </h2>
            <p style="font-size: 0.94rem; color: var(--text-body); line-height: 1.65; white-space: pre-line; margin: 0;">
              ${escapeHtml(act.learning_objectives)}
            </p>
          </section>
        `
            : ''
        }

        <div style="border-top: 1px solid var(--border); padding-top: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div style="font-size: 0.85rem; color: var(--text-muted); display: flex; gap: 1rem; flex-wrap: wrap;">
            <span><strong>${escapeHtml(tr('act_cat_label', 'الفئة:', 'Category:'))}</strong> ${escapeHtml(catLabel)}</span>
            <span>•</span>
            <span><strong>${escapeHtml(tr('act_diff_label', 'المستوى:', 'Difficulty:'))}</strong> ${escapeHtml(diffLabel)}</span>
            ${
              act.created_at
                ? `<span>•</span><span>${escapeHtml(tr('act_added_on', 'تاريخ الإضافة:', 'Added:'))} ${escapeHtml(i18n.formatDate(act.created_at))}</span>`
                : ''
            }
          </div>
          <button id="btn-assign-activity-detail-footer" type="button" class="btn btn-outline">
            <span aria-hidden="true">🎯</span> ${escapeHtml(tr('act_assign_now', 'تعيين الآن', 'Assign to a Child'))}
          </button>
        </div>
      </div>
    `;

    const backBtn = container.querySelector('#btn-back-to-activities');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (onBack) {
          onBack();
        } else {
          window.location.hash = '#/activities';
        }
      });
    }

    const handleAssignClick = () => {
      openActivityAssignModal({
        activity: act,
        onAssigned: (log) => {
          const msg = tr(
            'act_assigned_success',
            `تم تعيين النشاط "${act.title}" بنجاح.`,
            `Assigned "${act.title}" successfully!`
          );
          showToast(msg, 'success');
          const alertBox = container.querySelector('#activity-detail-alert');
          if (alertBox) {
            const childId = log?.child?.id || log?.child_id;
            alertBox.innerHTML = `
              <div class="alert alert-success" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
                <div><strong>✅</strong> ${escapeHtml(msg)}</div>
                ${
                  childId
                    ? `<a href="#/children/${childId}" class="btn btn-outline btn-sm">${escapeHtml(tr('act_view_child_profile', 'فتح ملف الطفل', 'View Child Profile'))}</a>`
                    : ''
                }
              </div>
            `;
          }
        },
      });
    };

    const assignTopBtn = container.querySelector('#btn-assign-activity-detail');
    const assignFooterBtn = container.querySelector('#btn-assign-activity-detail-footer');
    if (assignTopBtn) assignTopBtn.addEventListener('click', handleAssignClick);
    if (assignFooterBtn) assignFooterBtn.addEventListener('click', handleAssignClick);
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('act_load_err', 'تعذر تحميل تفاصيل النشاط.', 'Unable to load activity details.'))}
        <div style="margin-top: 1rem;">
          <a href="#/activities" class="btn btn-outline">${escapeHtml(tr('act_back_catalog', 'العودة إلى مكتبة الأنشطة', 'Back to Activities Catalog'))}</a>
        </div>
      </div>
    `;
  }
}
