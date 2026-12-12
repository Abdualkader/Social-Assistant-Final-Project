/**
 * Developmental Progress Reports Component
 * Supports generating, inspecting, printing, and deleting structured bilingual AR/EN reports.
 * Uses unified centered .modal-overlay / .modal-card dialogs.
 */
import { api } from '../api.js?v=20261207_v9';
import { i18n, t } from '../i18n.js?v=20261207_v9';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261207_v9';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function renderReportsComponent(container, { selectedChildId = null, openModal = false } = {}) {
  let childrenList = [];
  let reportsList = [];
  let activeReport = null;
  let filterChildId = selectedChildId ? Number(selectedChildId) : 0;

  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('rep_loading', 'جارٍ تحميل مركز التقارير...', 'Loading Progress Reports...'))}</p>
    </div>
  `;

  try {
    const [childRes, repRes] = await Promise.all([api.getChildren(), api.getReports()]);
    childrenList = childRes.success && Array.isArray(childRes.data) ? childRes.data : [];
    reportsList = repRes.success && Array.isArray(repRes.data) ? repRes.data : [];

    if (childrenList.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📑</div>
          <h2>${escapeHtml(tr('rep_no_children_title', 'لا توجد ملفات أطفال بعد', 'No Child Profiles Yet'))}</h2>
          <p>${escapeHtml(tr('rep_no_children_desc', 'أضف ملف طفل أولاً لتتمكن من إصدار تقارير المتابعة الدورية.', 'Add a child profile first before generating developmental progress reports.'))}</p>
          <a href="#/children" class="btn btn-primary">${escapeHtml(tr('dash_add_child', 'إضافة ملف طفل', 'Add Child Profile'))}</a>
        </div>
      `;
      return;
    }

    renderWorkspace();
    if (openModal) {
      openGenerateModal();
    }
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('rep_load_err', 'تعذر تحميل التقارير.', 'Failed to load reports.'))}
      </div>
    `;
  }

  function renderWorkspace() {
    const filtered = filterChildId
      ? reportsList.filter((r) => Number(r.child) === filterChildId || Number(r.child_id) === filterChildId)
      : reportsList;

    if (activeReport && !filtered.some((r) => r.id === activeReport.id)) {
      activeReport = filtered[0] || null;
    } else if (!activeReport && filtered.length > 0) {
      activeReport = filtered[0];
    }

    container.innerHTML = `
      <div class="reports-page">
        <div class="page-header no-print" style="margin-bottom: 1.5rem;">
          <div class="page-header-meta">
            <h1><span aria-hidden="true">📑</span> ${escapeHtml(tr('rep_page_title', 'مركز التقارير والملخصات السريرية', 'Clinical & Progress Reports'))}</h1>
            <p>${escapeHtml(tr('rep_page_sub', 'توليد تقارير دورية موثقة لمتابعة الأنشطة والسلوك ومشاركتها مع الأطباء والمدرسة.', 'Generate structured progress summaries to share with pediatricians, therapists, and educators.'))}</p>
          </div>
          <div class="page-header-actions">
            <button id="btn-open-generate-report" type="button" class="btn btn-primary">
              + ${escapeHtml(tr('rep_generate_btn', 'إصدار تقرير جديد', 'Generate New Report'))}
            </button>
          </div>
        </div>

        <div class="no-print" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
            <label for="rep-filter-child" style="margin: 0; font-size: 0.86rem; font-weight: 700;">${escapeHtml(tr('filter_by_child', 'تصفية حسب الطفل:', 'Filter by Child:'))}</label>
            <select id="rep-filter-child" class="form-select" style="width: auto; min-width: 210px;">
              <option value="0" ${filterChildId === 0 ? 'selected' : ''}>${escapeHtml(tr('all_children', 'جميع الأطفال', 'All Children'))}</option>
              ${childrenList.map((c) => `<option value="${c.id}" ${c.id === filterChildId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <span style="font-size: 0.85rem; color: var(--text-muted); font-variant-numeric: tabular-nums;">
            ${escapeHtml(tr('rep_total_count', 'عدد التقارير:', 'Reports:'))} <strong>${filtered.length}</strong>
          </span>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state no-print">
            <div class="empty-state-icon">📄</div>
            <h2>${escapeHtml(tr('rep_empty_title', 'لا توجد تقارير محفوظة بعد', 'No Saved Reports Yet'))}</h2>
            <p>${escapeHtml(tr('rep_empty_desc', 'أنشئ أول تقرير دوري لتجميع إحصائيات الأنشطة والسلوك وملاحظات الرعاية في وثيقة واحدة قابلة للطباعة.', 'Create your first progress report to compile activity scores, behavior counts, and caregiver notes in one printable summary.'))}</p>
            <button id="btn-empty-gen-report" type="button" class="btn btn-primary">+ ${escapeHtml(tr('rep_generate_btn', 'إصدار تقرير جديد', 'Generate New Report'))}</button>
          </div>
        `
            : `
          <div class="responsive-split-grid">
            <!-- Saved Reports List -->
            <aside class="no-print" style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${filtered
                .map((r) => {
                  const isActive = activeReport && activeReport.id === r.id;
                  const rChild = childrenList.find((c) => c.id === (r.child || r.child_id));
                  const childName = r.child_name || rChild?.name || tr('assign_child_label', 'طفل', 'Child');
                  const periodLbl = localizePeriod(r.reporting_period);
                  return `
                    <div class="card ${isActive ? 'card-accent-primary' : ''}" data-report-id="${r.id}" style="padding: 1rem; margin-bottom: 0; cursor: pointer; background: ${isActive ? 'var(--primary-soft)' : 'var(--surface)'}; border-color: ${isActive ? 'var(--primary)' : 'var(--border)'};">
                      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem;">
                        <div>
                          <div style="font-weight: 800; color: var(--text-heading); font-size: 0.98rem;">${escapeHtml(childName)}</div>
                          <div style="font-size: 0.82rem; color: var(--primary); font-weight: 600;">${escapeHtml(periodLbl)}</div>
                          <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">
                            📅 ${escapeHtml(i18n.formatDate(r.generated_at || r.created_at))}
                          </div>
                        </div>
                        <button type="button" class="btn btn-danger-outline btn-sm btn-del-report" data-del-id="${r.id}" aria-label="${escapeHtml(t('delete'))}">🗑️</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </aside>

            <!-- Active Report Printable Sheet -->
            <section class="printable-report-sheet">
              ${activeReport ? renderReportSheet(activeReport) : ''}
            </section>
          </div>
        `
        }
      </div>
    `;

    container.querySelector('#btn-open-generate-report')?.addEventListener('click', openGenerateModal);
    container.querySelector('#btn-empty-gen-report')?.addEventListener('click', openGenerateModal);

    const filterSel = container.querySelector('#rep-filter-child');
    if (filterSel) {
      filterSel.addEventListener('change', () => {
        filterChildId = Number(filterSel.value);
        activeReport = null;
        renderWorkspace();
      });
    }

    container.querySelectorAll('[data-report-id]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-del-report')) return;
        const id = Number(card.getAttribute('data-report-id'));
        activeReport = reportsList.find((r) => r.id === id) || null;
        renderWorkspace();
      });
    });

    container.querySelectorAll('.btn-del-report').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const delId = Number(btn.getAttribute('data-del-id'));
        const repObj = reportsList.find((r) => r.id === delId);
        if (!repObj) return;
        confirmDeleteReport(repObj, async () => {
          const res = await api.deleteReport(delId);
          if (res.success) {
            reportsList = reportsList.filter((r) => r.id !== delId);
            if (activeReport && activeReport.id === delId) activeReport = null;
            showToast(tr('rep_deleted_ok', 'تم حذف التقرير.', 'Report deleted.'), 'success');
            renderWorkspace();
          } else {
            showToast(res.error?.message || tr('rep_delete_err', 'تعذر حذف التقرير.', 'Failed to delete report.'), 'error');
          }
        });
      });
    });

    container.querySelector('#btn-print-report')?.addEventListener('click', () => window.print());
  }

  function renderReportSheet(rep) {
    const isAr = i18n.getLang() === 'ar';
    const rChild = childrenList.find((c) => c.id === (rep.child || rep.child_id));
    const childName = rep.child_name || rChild?.name || tr('assign_child_label', 'طفل', 'Child');
    const summaryData = rep.summary_metrics || rep.summary_data || rep.metrics_snapshot || {};    
    const actSnap = summaryData.activities || summaryData.activities_summary || {};
    const behSnap = summaryData.behaviors || summaryData.behaviors_summary || {};

    const totalCompleted = actSnap.total_completed ?? rep.total_activities_completed ?? 0;
    const avgScore = actSnap.average_score ?? rep.average_activity_score;
    const totalIncidents = behSnap.total_incidents ?? rep.total_behavior_incidents ?? 0;
    const avgInt = behSnap.average_intensity ?? rep.average_behavior_intensity;

    return `
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; border-bottom: 2px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.25rem;">
        <div>
          <span class="badge badge-primary" style="margin-bottom: 0.45rem;">${escapeHtml(tr('rep_official_badge', 'تقرير متابعة نمائي', 'Developmental Progress Summary'))}</span>
          <h2 style="font-size: 1.35rem; font-weight: 800; margin: 0 0 0.25rem 0;">${escapeHtml(childName)}</h2>
          <div style="font-size: 0.85rem; color: var(--text-muted);">
            <strong>${escapeHtml(tr('rep_period_lbl', 'الفترة:', 'Period:'))}</strong> ${escapeHtml(localizePeriod(rep.reporting_period))}
            • <strong>${escapeHtml(tr('rep_generated_lbl', 'تاريخ الإصدار:', 'Generated:'))}</strong> ${escapeHtml(i18n.formatDateTime(rep.generated_at || rep.created_at))}
          </div>
        </div>
        <button id="btn-print-report" type="button" class="btn btn-outline btn-sm no-print">
          🖨️ ${escapeHtml(tr('rep_print_btn', 'طباعة / حفظ PDF', 'Print / Save PDF'))}
        </button>
      </div>

      <div class="analytics-summary-grid" style="margin-bottom: 1.25rem;">
        <div class="stat-mini-card">
          <div class="stat-mini-val" style="color: var(--primary);">${totalCompleted}</div>
          <div class="stat-mini-label">${escapeHtml(tr('rep_stat_completed', 'الأنشطة المكتملة', 'Completed Activities'))}</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val" style="color: var(--secondary);">${avgScore !== null && avgScore !== undefined ? `${Math.round(Number(avgScore))}%` : '-'}</div>
          <div class="stat-mini-label">${escapeHtml(tr('rep_stat_avg_score', 'متوسط الدرجة', 'Avg Score'))}</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val">${totalIncidents}</div>
          <div class="stat-mini-label">${escapeHtml(tr('rep_stat_incidents', 'الملاحظات السلوكية', 'Behavior Logs'))}</div>
        </div>
        <div class="stat-mini-card">
          <div class="stat-mini-val" style="color: var(--warning);">${avgInt !== null && avgInt !== undefined ? `${Number(avgInt).toFixed(1)}/5` : '-'}</div>
          <div class="stat-mini-label">${escapeHtml(tr('rep_stat_avg_int', 'متوسط الشدة', 'Avg Intensity'))}</div>
        </div>
      </div>

      <div style="background: var(--surface-muted); border-radius: var(--radius-md); padding: 1rem 1.15rem; border-inline-start: 4px solid var(--primary); margin-bottom: 1rem;">
        <h3 style="font-size: 1rem; font-weight: 700; margin: 0 0 0.45rem 0;">
          📝 ${escapeHtml(tr('rep_notes_heading', 'الملاحظات النوعية والتوصيات', 'Qualitative Care Notes & Recommendations'))}
        </h3>
        <p style="margin: 0; font-size: 0.94rem; line-height: 1.7; color: var(--text-body); white-space: pre-wrap;">
          ${escapeHtml(rep.qualitative_notes || (isAr ? 'لم تُرفق ملاحظات نوعية إضافية مع هذا التقرير.' : 'No additional qualitative notes were included in this report.'))}
        </p>
      </div>

      <div style="font-size: 0.78rem; color: var(--text-muted); border-top: 1px solid var(--border); padding-top: 0.75rem;">
        ${escapeHtml(tr('rep_disclaimer', 'هذه الوثيقة ملخص لبيانات المتابعة المنزلية والاستشارية ولا تُغني عن التقييم الطبي السريري المباشر.', 'This document summarizes tracked caregiver and behavioral logs and is intended to support—not replace—clinical evaluation.'))}
      </div>
    `;
  }

  function openGenerateModal() {
    const existing = document.getElementById('generate-report-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'generate-report-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'rep-gen-modal-title');

    const preChildId = filterChildId || (childrenList[0]?.id ?? '');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 580px;">
        <div class="modal-header">
          <h2 id="rep-gen-modal-title" class="modal-title">📑 ${escapeHtml(tr('rep_modal_title', 'إصدار تقرير متابعة جديد', 'Generate Progress Report'))}</h2>
          <button type="button" class="modal-close-btn" id="btn-close-rep-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>

        <form id="generate-report-form" novalidate>
          <div class="modal-body">
            <div id="rep-modal-alert" aria-live="polite"></div>

            <div class="form-row">
              <div class="form-group">
                <label for="rep-child-input">${escapeHtml(tr('assign_child_label', 'الطفل', 'Child'))} <span class="required">*</span></label>
                <select id="rep-child-input" class="form-select" required>
                  ${childrenList.map((c) => `<option value="${c.id}" ${c.id === preChildId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>

              <div class="form-group">
                <label for="rep-period-input">${escapeHtml(tr('rep_period_lbl', 'الفترة الزمنية للتقرير', 'Reporting Period'))} <span class="required">*</span></label>
                <select id="rep-period-input" class="form-select" required>
                  <option value="7 Days Summary" data-days="7">${escapeHtml(tr('rep_opt_7d', 'ملخص آخر 7 أيام', 'Last 7 Days Summary'))}</option>
                  <option value="30 Days Monthly Progress" data-days="30" selected>${escapeHtml(tr('rep_opt_30d', 'التقرير الشهري (آخر 30 يوماً)', 'Monthly Progress (Last 30 Days)'))}</option>
                  <option value="90 Days Quarterly Review" data-days="90">${escapeHtml(tr('rep_opt_90d', 'المراجعة ربع السنوية (90 يوماً)', 'Quarterly Review (90 Days)'))}</option>
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="rep-notes-input">${escapeHtml(tr('rep_qual_notes', 'ملاحظات الأهل والأخصائي (اختياري)', 'Caregiver / Specialist Observations (Optional)'))}</label>
              <textarea id="rep-notes-input" class="form-textarea" rows="4" placeholder="${escapeHtml(tr('rep_notes_placeholder', 'مثال: تحسن واضح في التواصل البصري أثناء الأنشطة الصباحية، مع استمرار الحاجة لسماعات عازلة في البيئات الصاخبة.', 'e.g., Noticeable improvement in morning eye contact and calming routine response...'))}"></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="btn-cancel-rep-modal">${escapeHtml(t('cancel'))}</button>
            <button type="submit" class="btn btn-primary" id="btn-submit-rep-modal">📑 ${escapeHtml(tr('rep_create_submit', 'إنشاء التقرير', 'Create Report'))}</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-rep-modal').addEventListener('click', dismiss);
    overlay.querySelector('#btn-cancel-rep-modal').addEventListener('click', dismiss);

    const form = overlay.querySelector('#generate-report-form');
    const submitBtn = overlay.querySelector('#btn-submit-rep-modal');
    const alertBox = overlay.querySelector('#rep-modal-alert');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';

      const childIdVal = Number(overlay.querySelector('#rep-child-input').value);
      const periodSel = overlay.querySelector('#rep-period-input');
      const selectedOpt = periodSel.options[periodSel.selectedIndex];
      const daysVal = Number(selectedOpt.getAttribute('data-days') || 30);
      const periodText = periodSel.value;
      const qualNotes = overlay.querySelector('#rep-notes-input').value.trim();

      const origHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('generating', 'جارٍ الإنشاء...', 'Generating...'))}`;

      try {
        const res = await api.generateReport({
          child_id: childIdVal,
          reporting_period: periodText,
          days: daysVal,
          qualitative_notes: qualNotes,
        });

        if (res.success && res.data) {
          reportsList.unshift(res.data);
          activeReport = res.data;
          dismiss();
          showToast(tr('rep_created_ok', 'تم إنشاء التقرير وحفظه بنجاح.', 'Report generated successfully!'), 'success');
          renderWorkspace();
        } else {
          alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('rep_create_err', 'تعذر إنشاء التقرير.', 'Failed to generate report.'))}</div>`;
        }
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('rep_create_err', 'حدث خطأ أثناء إنشاء التقرير.', 'Error generating report.'))}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    });
  }

  function confirmDeleteReport(rep, onConfirm) {
    const existing = document.getElementById('confirm-rep-del-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'confirm-rep-del-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 440px;">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(tr('rep_confirm_del_title', 'حذف التقرير', 'Delete Report'))}</h3>
          <button type="button" class="modal-close-btn" id="btn-close-rep-del" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>
        <div class="modal-body">
          <p style="margin: 0;">${escapeHtml(tr('rep_confirm_del_msg', 'هل أنت متأكد من حذف هذا التقرير؟ لا يمكن التراجع عن الحذف.', 'Are you sure you want to delete this report? This action cannot be undone.'))}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-rep-del">${escapeHtml(t('cancel'))}</button>
          <button type="button" class="btn btn-danger" id="btn-accept-rep-del">${escapeHtml(t('delete'))}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-rep-del').addEventListener('click', dismiss);
    overlay.querySelector('#btn-cancel-rep-del').addEventListener('click', dismiss);
    overlay.querySelector('#btn-accept-rep-del').addEventListener('click', async () => {
      dismiss();
      await onConfirm();
    });
  }
}

function localizePeriod(periodStr) {
  const isAr = i18n.getLang() === 'ar';
  const raw = String(periodStr || '');
  if (!isAr) return raw || 'Monthly Progress';
  if (raw.includes('7')) return 'ملخص آخر 7 أيام';
  if (raw.includes('90') || raw.toLowerCase().includes('quarter')) return 'المراجعة ربع السنوية (90 يوماً)';
  if (raw.includes('30') || raw.toLowerCase().includes('month')) return 'التقرير الشهري (30 يوماً)';
  return raw || 'تقرير دوري';
}
