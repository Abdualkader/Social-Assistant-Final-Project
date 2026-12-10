/**
 * Specialist Clinical Workspace Dashboard Component
 * Fixes dimension/overflow issues on zoom/narrow screens, uses logical CSS borders,
 * centered white modals, and full bilingual AR/EN UI.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';
import { openActivityAssignModal } from './activityAssignModal.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function renderSpecialistDashboardComponent(container) {
  let dashboardData = null;
  let specialistsList = [];

  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('spec_loading', 'جارٍ تحميل بوابة الأخصائيين...', 'Loading Clinical Workspace...'))}</p>
    </div>
  `;

  try {
    await loadDashboard();
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('spec_load_err', 'تعذر تحميل لوحة الأخصائي.', 'Failed to load specialist dashboard.'))}
      </div>
    `;
  }

  async function loadDashboard() {
    const res = await api.getSpecialistDashboard();
    if (!res.success || !res.data) {
      throw new Error(res.error?.message || tr('spec_load_err', 'تعذر تحميل بيانات الأخصائي.', 'Could not fetch specialist dashboard data.'));
    }
    dashboardData = res.data;
    renderDashboard();
  }

  function renderDashboard() {
    const isAr = i18n.getLang() === 'ar';
    const {
      specialist = {},
      summary = {},
      assigned_children = [],
      recent_behavior_alerts = [],
    } = dashboardData;

    const totalPatients = Number(summary.total_assigned_children || 0);
    const highIntensity = Number(summary.high_intensity_alerts_week || 0);
    const completedActs = Number(summary.total_completed_activities || 0);
    const pendingActs = Number(summary.total_pending_activities || 0);

    container.innerHTML = `
      <div class="specialist-dashboard-page">
        <!-- Clinical Header Banner -->
        <section class="hero-gradient-banner" style="margin-bottom: 1.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
            <div>
              <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 0.4rem;">
                <span class="badge" style="background: rgba(255,255,255,0.22); color: #ffffff; border: 1px solid rgba(255,255,255,0.35);">
                  🩺 ${escapeHtml(tr('spec_portal_badge', 'البوابة الإكلينيكية للأخصائيين', 'Specialist Clinical Portal'))}
                </span>
                ${
                  specialist.clinic
                    ? `<span class="badge" style="background: rgba(255,255,255,0.16); color: #ffffff;">${escapeHtml(specialist.clinic)}</span>`
                    : ''
                }
              </div>
              <h1 style="margin-bottom: 0.3rem;">
                ${escapeHtml(tr('spec_welcome_prefix', 'مرحباً د.', 'Welcome,'))} ${escapeHtml(specialist.name || tr('role_specialist', 'أخصائي', 'Specialist'))}
              </h1>
              <p style="margin: 0; font-size: 0.94rem;">
                ${escapeHtml(specialist.specialization || tr('spec_default_role', 'متابعة حالات الأطفال والخطط النمائية والتكامل الحسي', 'Developmental pediatrics, behavior monitoring & intervention guidance'))}
              </p>
            </div>

            <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
              <button type="button" id="btn-spec-directory" class="btn btn-sm" style="background: rgba(255,255,255,0.18); color: #ffffff; border: 1px solid rgba(255,255,255,0.35);">
                🏥 ${escapeHtml(tr('spec_directory_btn', 'دليل الأخصائيين', 'Clinicians Directory'))}
              </button>
              <a href="#/community" class="btn btn-sm" style="background: #ffffff; color: var(--primary); font-weight: 700;">
                💬 ${escapeHtml(t('nav_community'))}
              </a>
            </div>
          </div>
        </section>

        <!-- 4 Clinical KPI Cards -->
        <section class="analytics-summary-grid" style="margin-bottom: 1.5rem;">
          <article class="kpi-card">
            <div class="kpi-card-label">${escapeHtml(tr('spec_kpi_caseload', 'الحالات المتابعة', 'Assigned Caseload'))}</div>
            <div class="kpi-card-value" style="color: var(--secondary);">${totalPatients}</div>
            <div class="kpi-card-sub">${escapeHtml(tr('spec_kpi_caseload_sub', 'ملفات الأطفال المفوضة للمتابعة', 'Active child profiles linked'))}</div>
          </article>

          <article class="kpi-card">
            <div class="kpi-card-label">${escapeHtml(tr('spec_kpi_alerts', 'تنبيهات الشدة العالية (7 أيام)', 'High-Intensity Alerts (7d)'))}</div>
            <div class="kpi-card-value" style="color: ${highIntensity > 0 ? 'var(--danger)' : 'var(--success)'};">${highIntensity}</div>
            <div class="kpi-card-sub">
              ${escapeHtml(highIntensity > 0 ? tr('spec_kpi_alerts_warn', 'تتطلب مراجعة وتعديلاً للخطة الحسية', 'Requires behavioral plan review') : tr('spec_kpi_alerts_ok', 'لا توجد نوبات شديدة هذا الأسبوع', 'Calm week across monitored cases'))}
            </div>
          </article>

          <article class="kpi-card">
            <div class="kpi-card-label">${escapeHtml(tr('spec_kpi_completed', 'الأنشطة المنجزة', 'Completed Interventions'))}</div>
            <div class="kpi-card-value" style="color: var(--primary);">${completedActs}</div>
            <div class="kpi-card-sub">${escapeHtml(tr('spec_kpi_completed_sub', 'جلسات تم إتمامها وتوثيقها', 'Sessions logged by caregivers'))}</div>
          </article>

          <article class="kpi-card">
            <div class="kpi-card-label">${escapeHtml(tr('spec_kpi_pending', 'أنشطة بانتظار التنفيذ', 'Pending Assignments'))}</div>
            <div class="kpi-card-value" style="color: var(--warning);">${pendingActs}</div>
            <div class="kpi-card-sub">${escapeHtml(tr('spec_kpi_pending_sub', 'خطط علاجية قيد التنفيذ المنزلي', 'Home exercises in progress'))}</div>
          </article>
        </section>

        <!-- Urgent High-Intensity Alerts Feed -->
        ${
          recent_behavior_alerts.length > 0
            ? `
          <section class="card card-accent-primary" style="margin-bottom: 1.5rem; background: var(--danger-soft);">
            <h2 style="font-size: 1.12rem; font-weight: 800; color: var(--danger); margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">
              <span aria-hidden="true">🚨</span>
              <span>${escapeHtml(tr('spec_urgent_alerts_title', 'تنبيهات السلوك مرتفعة الشدة الأخيرة', 'Recent High-Intensity Behavioral Alerts'))}</span>
            </h2>
            <div style="display: flex; flex-direction: column; gap: 0.65rem;">
              ${recent_behavior_alerts
                .map(
                  (al) => `
                <div style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem;">
                  <div style="flex: 1; min-width: 220px;">
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 3px;">
                      <strong style="color: var(--text-heading);">${escapeHtml(al.child_name || '')}</strong>
                      <span class="badge badge-danger">${escapeHtml(isAr ? `الشدة ${al.intensity}/5` : `Intensity ${al.intensity}/5`)}</span>
                      <span class="badge badge-neutral">${escapeHtml(al.behavior_type_display || al.behavior_type || '')}</span>
                    </div>
                    <p style="margin: 0; font-size: 0.9rem; color: var(--text-body);">${escapeHtml(al.observation || '')}</p>
                    ${al.trigger_description ? `<div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px;">⚡ ${escapeHtml(al.trigger_description)}</div>` : ''}
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <span style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(i18n.formatDateTime(al.timestamp))}</span>
                    <a href="#/children/${al.child_id}" class="btn btn-outline btn-sm">${escapeHtml(tr('spec_review_case', 'مراجعة الملف', 'Review Case'))}</a>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
            : ''
        }

        <!-- Monitored Child Roster -->
        <section>
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem;">
            <div>
              <h2 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 2px;">
                👩‍⚕️ ${escapeHtml(tr('spec_roster_title', 'الحالات المفوضة للمتابعة', 'Monitored Child Profiles'))}
              </h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); margin: 0;">
                ${escapeHtml(tr('spec_roster_sub', 'استعراض التقدم، تعيين الأنشطة العلاجية، ومراجعة تقارير السلوك لكل طفل.', 'Inspect progress, assign therapeutic activities, and review sensory/behavioral trends.'))}
              </p>
            </div>
          </div>

          ${
            assigned_children.length === 0
              ? `
            <div class="empty-state">
              <div class="empty-state-icon">🩺</div>
              <h2>${escapeHtml(tr('spec_no_patients_title', 'لا توجد حالات مرتبطة بحسابك حالياً', 'No Linked Child Profiles Yet'))}</h2>
              <p>${escapeHtml(tr('spec_no_patients_desc', 'يمكن لأولياء الأمور تفويضك لمتابعة ملف أطفالهم عبر صفحة "فريق الرعاية" في ملف الطفل.', 'Parents can authorize you to monitor their child via the Care Team button inside their Child Profile.'))}</p>
            </div>
          `
              : `
            <div class="responsive-split-grid">
              ${assigned_children.map((ch) => renderChildRosterCard(ch, isAr)).join('')}
            </div>
          `
          }
        </section>
      </div>
    `;

    container.querySelector('#btn-spec-directory')?.addEventListener('click', openDirectoryModal);

    container.querySelectorAll('.btn-spec-assign-act').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = Number(btn.getAttribute('data-child-id'));
        const cObj = assigned_children.find((c) => c.id === cid) || { id: cid, name: btn.getAttribute('data-child-name') };
        openActivityAssignModal({
          child: cObj,
          onAssigned: () => loadDashboard(),
        });
      });
    });

    container.querySelectorAll('.btn-spec-unlink').forEach((btn) => {
      btn.addEventListener('click', () => {
        const assignId = Number(btn.getAttribute('data-assign-id'));
        const childName = btn.getAttribute('data-child-name');
        confirmUnlinkChild(assignId, childName);
      });
    });
  }

  function renderChildRosterCard(ch, isAr) {
    const scoreText = ch.average_score !== null && ch.average_score !== undefined ? `${Math.round(Number(ch.average_score))}%` : '-';
    const ageLabel = ch.age ? (isAr ? `${ch.age} سنوات` : `${ch.age} yrs`) : '';

    return `
      <article class="card card-accent-teal" style="margin-bottom: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.65rem; margin-bottom: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <div class="child-avatar" style="width: 46px; height: 46px; font-size: 1.2rem;" aria-hidden="true">
                ${escapeHtml(ch.name ? ch.name[0].toUpperCase() : '👶')}
              </div>
              <div>
                <h3 style="font-size: 1.12rem; font-weight: 800; margin: 0 0 2px 0;">${escapeHtml(ch.name)}</h3>
                <div style="font-size: 0.82rem; color: var(--text-muted);">
                  ${escapeHtml(ch.diagnosis_display || ch.diagnosis_info || tr('diag_default', 'طيف التوحد', 'ASD Spectrum'))}
                  ${ageLabel ? ` • ${escapeHtml(ageLabel)}` : ''}
                </div>
              </div>
            </div>
            <span class="badge badge-primary">${escapeHtml(tr('spec_linked_badge', 'مفوض', 'Authorized'))}</span>
          </div>

          <div style="font-size: 0.84rem; color: var(--text-body); margin-bottom: 0.85rem;">
            <strong>${escapeHtml(tr('spec_parent_lbl', 'ولي الأمر:', 'Parent:'))}</strong> ${escapeHtml(ch.parent_name || '')}
            ${ch.sensory_notes ? `<div style="margin-top: 4px; color: var(--text-muted);">✨ ${escapeHtml(ch.sensory_notes.slice(0, 90))}${ch.sensory_notes.length > 90 ? '...' : ''}</div>` : ''}
          </div>

          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
            <div class="stat-mini-card" style="padding: 0.55rem;">
              <div class="stat-mini-val" style="font-size: 1.15rem; color: var(--success);">${ch.completed_activities || 0}</div>
              <div class="stat-mini-label">${escapeHtml(tr('spec_mini_done', 'مكتمل', 'Done'))}</div>
            </div>
            <div class="stat-mini-card" style="padding: 0.55rem;">
              <div class="stat-mini-val" style="font-size: 1.15rem; color: var(--warning);">${ch.pending_activities || 0}</div>
              <div class="stat-mini-label">${escapeHtml(tr('spec_mini_pending', 'متبقي', 'Pending'))}</div>
            </div>
            <div class="stat-mini-card" style="padding: 0.55rem;">
              <div class="stat-mini-val" style="font-size: 1.15rem; color: var(--primary);">${escapeHtml(scoreText)}</div>
              <div class="stat-mini-label">${escapeHtml(tr('spec_mini_avg', 'المتوسط', 'Avg'))}</div>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 0.45rem; flex-wrap: wrap; border-top: 1px solid var(--border); padding-top: 0.85rem;">
          <a href="#/children/${ch.id}" class="btn btn-outline btn-sm">${escapeHtml(tr('view_details', 'الملف', 'Profile'))}</a>
          <a href="#/analytics?child_id=${ch.id}" class="btn btn-outline btn-sm">📈 ${escapeHtml(t('nav_analytics'))}</a>
          <a href="#/reports?child_id=${ch.id}" class="btn btn-outline btn-sm">📑 ${escapeHtml(t('nav_reports'))}</a>
          <button type="button" class="btn btn-primary btn-sm btn-spec-assign-act" data-child-id="${ch.id}" data-child-name="${escapeHtml(ch.name)}">
            🎯 ${escapeHtml(tr('activity.assign_to_child', 'تعيين نشاط', 'Assign Activity'))}
          </button>
          ${
            ch.assignment_id
              ? `<button type="button" class="btn btn-danger-outline btn-sm btn-spec-unlink" data-assign-id="${ch.assignment_id}" data-child-name="${escapeHtml(ch.name)}" aria-label="${escapeHtml(tr('spec_unlink_btn', 'إلغاء الربط', 'Unlink'))}">🔓</button>`
              : ''
          }
        </div>
      </article>
    `;
  }

  function confirmUnlinkChild(assignId, childName) {
    const existing = document.getElementById('confirm-unlink-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'confirm-unlink-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 440px;">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(tr('spec_unlink_title', 'إنهاء متابعة الحالة', 'Unlink Child Profile'))}</h3>
          <button type="button" class="modal-close-btn" id="btn-close-unlink" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>
        <div class="modal-body">
          <p style="margin: 0;">${escapeHtml(tr('spec_unlink_msg', `هل تريد إزالة ربط المتابعة مع ${childName}؟`, `Remove your specialist assignment for ${childName}?`))}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-unlink">${escapeHtml(t('cancel'))}</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-unlink">${escapeHtml(tr('spec_unlink_confirm', 'نعم، إزالة الربط', 'Yes, Remove'))}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-unlink').addEventListener('click', dismiss);
    overlay.querySelector('#btn-cancel-unlink').addEventListener('click', dismiss);
    overlay.querySelector('#btn-confirm-unlink').addEventListener('click', async () => {
      dismiss();
      try {
        await api.deleteSpecialistAssignment(assignId);
        showToast(tr('spec_unlink_ok', 'تم إزالة ربط المتابعة.', 'Assignment removed.'), 'success');
        await loadDashboard();
      } catch (err) {
        showToast(err.message || tr('spec_unlink_err', 'تعذر إزالة الربط.', 'Failed to remove assignment.'), 'error');
      }
    });
  }

  async function openDirectoryModal() {
    const existing = document.getElementById('specialist-directory-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'specialist-directory-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'dir-modal-title');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 680px;">
        <div class="modal-header">
          <h2 id="dir-modal-title" class="modal-title">🏥 ${escapeHtml(tr('spec_directory_btn', 'دليل الأخصائيين المعتمدين', 'Verified Clinicians Directory'))}</h2>
          <button type="button" class="modal-close-btn" id="btn-close-dir-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>
        <div class="modal-body" id="dir-modal-body">
          <div class="loading-placeholder" style="padding: 1.5rem;">
            <span class="spinner-inline" aria-hidden="true"></span>
            <span>${escapeHtml(tr('loading', 'جارٍ التحميل...', 'Loading directory...'))}</span>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-close-dir-bottom">${escapeHtml(t('close'))}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-dir-modal').addEventListener('click', dismiss);
    overlay.querySelector('#btn-close-dir-bottom').addEventListener('click', dismiss);

    const body = overlay.querySelector('#dir-modal-body');
    try {
      if (specialistsList.length === 0) {
        const dirRes = await api.getSpecialistsDirectory();
        specialistsList = dirRes.success && Array.isArray(dirRes.data) ? dirRes.data : [];
      }

      if (specialistsList.length === 0) {
        body.innerHTML = `<p style="text-align: center; color: var(--text-muted);">${escapeHtml(tr('spec_dir_empty', 'لا يوجد أخصائيون مسجلون حالياً.', 'No specialists listed yet.'))}</p>`;
        return;
      }

      body.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          ${specialistsList
            .map(
              (s) => `
            <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem;">
              <div style="font-weight: 800; color: var(--text-heading); font-size: 0.98rem;">${escapeHtml(s.full_name)}</div>
              <div style="font-size: 0.84rem; color: var(--secondary); font-weight: 600;">${escapeHtml(s.role_title || '')} • ${escapeHtml(s.clinic || '')}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 2px;">${escapeHtml(s.specialization || '')}</div>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    } catch (err) {
      body.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('spec_dir_err', 'تعذر تحميل دليل الأخصائيين.', 'Failed to load directory.'))}</div>`;
    }
  }
}
