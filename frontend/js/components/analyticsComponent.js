/**
 * Developmental Analytics Component
 * Accurate Bilingual AR/EN Metrics, Fixed Average Mastery Card,
 * Timeline Visualizations, and Responsive Layout (no overflow on zoom/mobile).
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function renderAnalyticsComponent(container, { selectedChildId = null } = {}) {
  let childrenList = [];
  let currentChildId = selectedChildId ? Number(selectedChildId) : null;
  let currentDays = 30;
  let isFetching = false;

  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('ana_loading', 'جارٍ تحميل التحليلات والبيانات...', 'Loading Developmental Analytics...'))}</p>
    </div>
  `;

  try {
    const childRes = await api.getChildren();
    if (!childRes.success || !Array.isArray(childRes.data) || childRes.data.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📈</div>
          <h2>${escapeHtml(tr('ana_no_children_title', 'لا توجد ملفات أطفال بعد', 'No Child Profiles Yet'))}</h2>
          <p>${escapeHtml(tr('ana_no_children_desc', 'أضف ملف طفل أولاً لعرض مؤشرات التقدم والتحليلات التطورية.', 'Add a child profile first to unlock activity mastery and behavioral progress analytics.'))}</p>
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
    await loadAnalyticsData();
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('ana_load_err', 'تعذر تحميل صفحة التحليلات.', 'Failed to initialize analytics.'))}
      </div>
    `;
  }

  function renderShell() {
    container.innerHTML = `
      <div class="analytics-page">
        <div class="page-header" style="margin-bottom: 1.5rem;">
          <div class="page-header-meta">
            <h1><span aria-hidden="true">📈</span> ${escapeHtml(tr('ana_page_title', 'تحليلات التقدم والتطور', 'Developmental Analytics & Insights'))}</h1>
            <p>${escapeHtml(tr('ana_page_sub', 'متابعة دقيقة لإتقان الأنشطة وتوزيع المهارات واتجاهات السلوك عبر الزمن.', 'Accurate tracking of activity mastery, skill distribution, and behavioral trends over time.'))}</p>
          </div>
          <div class="page-header-actions" style="flex-wrap: wrap;">
            <a href="#/reports?child_id=${currentChildId}" id="btn-ana-to-reports" class="btn btn-outline btn-sm">
              📑 ${escapeHtml(t('nav_reports'))}
            </a>
            <a href="#/assistant?child_id=${currentChildId}" id="btn-ana-to-assistant" class="btn btn-primary btn-sm">
              🤖 ${escapeHtml(t('nav_ai_assistant'))}
            </a>
          </div>
        </div>

        <section class="card" style="margin-bottom: 1.5rem; padding: 1.15rem;">
          <div style="display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
            <div class="form-group" style="margin-bottom: 0; min-width: 240px; flex: 1; max-width: 380px;">
              <label for="ana-child-select">${escapeHtml(tr('select_child', 'اختيار الطفل', 'Select Child'))}</label>
              <select id="ana-child-select" class="form-select">
                ${childrenList.map((c) => `<option value="${c.id}" ${c.id === currentChildId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>

            <div>
              <div style="font-size: 0.82rem; font-weight: 700; color: var(--text-muted); margin-bottom: 0.4rem;">
                ${escapeHtml(tr('ana_timeframe_label', 'الفترة الزمنية:', 'Timeframe:'))}
              </div>
              <div class="timeframe-pill-group" role="group" aria-label="${escapeHtml(tr('ana_timeframe_label', 'الفترة الزمنية', 'Timeframe'))}">
                <button type="button" class="timeframe-btn ${currentDays === 7 ? 'active' : ''}" data-days="7">${escapeHtml(tr('period_7d', 'آخر 7 أيام', 'Last 7 Days'))}</button>
                <button type="button" class="timeframe-btn ${currentDays === 30 ? 'active' : ''}" data-days="30">${escapeHtml(tr('period_30d', 'آخر 30 يوماً', 'Last 30 Days'))}</button>
                <button type="button" class="timeframe-btn ${currentDays === 90 ? 'active' : ''}" data-days="90">${escapeHtml(tr('period_90d', 'آخر 90 يوماً', 'Last 90 Days'))}</button>
              </div>
            </div>
          </div>
        </section>

        <div id="analytics-content-area"></div>
      </div>
    `;

    const childSelect = container.querySelector('#ana-child-select');
    childSelect.addEventListener('change', () => {
      currentChildId = Number(childSelect.value);
      const repLink = container.querySelector('#btn-ana-to-reports');
      const aiLink = container.querySelector('#btn-ana-to-assistant');
      if (repLink) repLink.href = `#/reports?child_id=${currentChildId}`;
      if (aiLink) aiLink.href = `#/assistant?child_id=${currentChildId}`;
      loadAnalyticsData();
    });

    container.querySelectorAll('.timeframe-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isFetching) return;
        currentDays = Number(btn.getAttribute('data-days'));
        container.querySelectorAll('.timeframe-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadAnalyticsData();
      });
    });
  }

  async function loadAnalyticsData() {
    const contentArea = container.querySelector('#analytics-content-area');
    if (!contentArea || isFetching) return;
    isFetching = true;

    contentArea.innerHTML = `
      <div class="loading-placeholder" style="padding: 3rem;">
        <span class="spinner" aria-hidden="true"></span>
        <span>${escapeHtml(tr('ana_computing', 'جارٍ تحليل البيانات...', 'Analyzing child metrics...'))}</span>
      </div>
    `;

    try {
      const res = await api.getChildAnalytics(currentChildId, currentDays);
      if (!res.success || !res.data) {
        contentArea.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('ana_load_err', 'تعذر تحميل التحليلات.', 'Could not load analytics data.'))}</div>`;
        return;
      }
      renderAnalyticsBody(contentArea, res.data);
    } catch (err) {
      contentArea.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('ana_load_err', 'حدث خطأ أثناء تحميل التحليلات.', 'Error loading analytics.'))}</div>`;
    } finally {
      isFetching = false;
    }
  }

  function renderAnalyticsBody(mount, data) {
    const isAr = i18n.getLang() === 'ar';
    const child = data.child || {};
    const aSum = data.activities_summary || {};
    const bSum = data.behaviors_summary || {};
    const trend = data.developmental_trend || {};

    const totalAssigned = Number(aSum.total_assigned || 0);
    const totalCompleted = Number(aSum.total_completed || 0);
    const pendingCount = Number(aSum.pending_count ?? Math.max(0, totalAssigned - totalCompleted));
    const completionRate = Math.round(Number(aSum.completion_rate || 0));

    const hasScores = totalCompleted > 0 && aSum.average_score !== null && aSum.average_score !== undefined;
    const avgScoreVal = hasScores ? `${Math.round(Number(aSum.average_score))}%` : '-';
    const highScore = hasScores && aSum.highest_score !== null && aSum.highest_score !== undefined ? `${Math.round(Number(aSum.highest_score))}%` : '--';
    const lowScore = hasScores && aSum.lowest_score !== null && aSum.lowest_score !== undefined ? `${Math.round(Number(aSum.lowest_score))}%` : '--';

    const brackets = aSum.mastery_brackets || { mastered: 0, proficient: 0, needs_support: 0 };
    const intDist = bSum.intensity_distribution || { low: 0, medium: 0, high: 0 };
    const totalIncidents = Number(bSum.total_incidents || 0);
    const avgIntensityNum = Number(bSum.average_intensity || 0);
    const avgIntensityDisplay = totalIncidents > 0 ? `${avgIntensityNum.toFixed(1)} / 5` : '0 / 5';

    const intensityLevelText =
      totalIncidents === 0
        ? tr('ana_no_incidents_recorded', 'لا توجد ملاحظات مسجلة في هذه الفترة', 'No incidents logged in this period')
        : avgIntensityNum <= 2.2
          ? tr('ana_int_calm', 'مستوى هادئ ومنخفض الشدة', 'Calm & low-intensity pattern')
          : avgIntensityNum <= 3.4
            ? tr('ana_int_mod', 'مستوى متوسط يتطلب متابعة روتينية', 'Moderate pattern — monitor transitions')
            : tr('ana_int_high', 'شدة مرتفعة — يوصى بتكثيف استراتيجيات التهدئة', 'Elevated intensity — reinforce calming plan');

    const localizedTrend = getLocalizedTrend(trend, child.name, aSum, bSum, isAr);
    const categories = Array.isArray(aSum.by_category) ? aSum.by_category : [];
    const byType = Array.isArray(bSum.by_type) ? bSum.by_type : [];
    const topTriggers = Array.isArray(bSum.top_triggers) ? bSum.top_triggers : [];
    const topInterventions = Array.isArray(bSum.top_interventions) ? bSum.top_interventions : [];
    const weeklyTimeline = Array.isArray(aSum.weekly_timeline) ? aSum.weekly_timeline : [];
    const intensityTimeline = Array.isArray(bSum.intensity_timeline) ? bSum.intensity_timeline : [];

    mount.innerHTML = `
      <!-- Developmental Trend Banner -->
      <section class="trend-banner-card trend-${escapeHtml(localizedTrend.tone)}" style="margin-bottom: 1.5rem;">
        <div class="trend-banner-icon" aria-hidden="true">${localizedTrend.icon}</div>
        <div style="flex: 1; min-width: 220px;">
          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
            <span class="badge ${localizedTrend.badgeClass}">${escapeHtml(localizedTrend.label)}</span>
            <span style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">
              ${escapeHtml(child.name || '')} • ${escapeHtml(isAr ? `آخر ${currentDays} يوماً` : `Last ${currentDays} Days`)}
            </span>
          </div>
          <p style="margin: 0; font-size: 0.96rem; line-height: 1.6; color: var(--text-heading); font-weight: 500;">
            ${escapeHtml(localizedTrend.narrative)}
          </p>
        </div>
      </section>

      <!-- 4 Accuracy-Verified KPI Summary Cards -->
      <section class="analytics-summary-grid" style="margin-bottom: 1.5rem;">
        <!-- Card 1: Completion Rate -->
        <article class="kpi-card">
          <div class="kpi-card-label">${escapeHtml(tr('ana_card_completion', 'نسبة إتمام الأنشطة', 'Activity Completion Rate'))}</div>
          <div class="kpi-card-value" style="color: var(--primary);">${completionRate}%</div>
          <div class="kpi-card-sub">
            ${escapeHtml(
              isAr
                ? `تم إتمام ${totalCompleted} من ${totalAssigned} (${pendingCount} قيد التنفيذ)`
                : `${totalCompleted} of ${totalAssigned} completed (${pendingCount} pending)`
            )}
          </div>
        </article>

        <!-- Card 2: Fixed Average Mastery Score & Accuracy Brackets -->
        <article class="kpi-card">
          <div class="kpi-card-label">${escapeHtml(tr('ana_card_avg_score', 'متوسط درجة الإتقان', 'Average Mastery Score'))}</div>
          <div class="kpi-card-value" style="color: var(--secondary);">${escapeHtml(avgScoreVal)}</div>
          <div class="kpi-card-sub" style="margin-bottom: 0.5rem;">
            ${escapeHtml(
              isAr
                ? `أعلى درجة: ${highScore} • أدنى درجة: ${lowScore}`
                : `Highest Score: ${highScore} • Lowest Score: ${lowScore}`
            )}
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap; font-size: 0.76rem;">
            <span class="badge badge-success">${escapeHtml(isAr ? `متقن (≥80%): ${brackets.mastered || 0}` : `Mastered (≥80%): ${brackets.mastered || 0}`)}</span>
            <span class="badge badge-warning">${escapeHtml(isAr ? `متقدم (60–79%): ${brackets.proficient || 0}` : `Proficient (60–79%): ${brackets.proficient || 0}`)}</span>
            <span class="badge badge-danger">${escapeHtml(isAr ? `يحتاج دعماً (<60%): ${brackets.needs_support || 0}` : `Needs Support (<60%): ${brackets.needs_support || 0}`)}</span>
          </div>
        </article>

        <!-- Card 3: Behavior Observations Count -->
        <article class="kpi-card">
          <div class="kpi-card-label">${escapeHtml(tr('ana_card_incidents', 'الملاحظات السلوكية', 'Behavior Observations'))}</div>
          <div class="kpi-card-value" style="color: var(--text-heading);">${totalIncidents}</div>
          <div class="kpi-card-sub">
            ${escapeHtml(
              isAr
                ? `منخفضة: ${intDist.low || 0} • متوسطة: ${intDist.medium || 0} • مرتفعة: ${intDist.high || 0}`
                : `Low: ${intDist.low || 0} • Medium: ${intDist.medium || 0} • High: ${intDist.high || 0}`
            )}
          </div>
        </article>

        <!-- Card 4: Average Behavior Intensity -->
        <article class="kpi-card">
          <div class="kpi-card-label">${escapeHtml(tr('ana_card_intensity', 'متوسط شدة السلوك', 'Average Behavior Intensity'))}</div>
          <div class="kpi-card-value" style="color: ${avgIntensityNum >= 3.5 ? 'var(--danger)' : avgIntensityNum >= 2.3 ? 'var(--warning)' : 'var(--success)'};">
            ${escapeHtml(avgIntensityDisplay)}
          </div>
          <div class="kpi-card-sub">${escapeHtml(intensityLevelText)}</div>
        </article>
      </section>

      <!-- Domain Mastery & Behavior Distribution -->
      <section class="responsive-split-grid" style="margin-bottom: 1.5rem;">
        <!-- Activities by Category -->
        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 1rem;">
            🎯 ${escapeHtml(tr('ana_cat_mastery_title', 'توزيع الأنشطة والإتقان حسب المجال', 'Activity Progress by Skill Domain'))}
          </h2>
          ${
            categories.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_cat_data', 'لا توجد أنشطة مسجلة في هذه الفترة الزمنية.', 'No activity data available for this timeframe.'))}</p>`
              : `<div style="display: flex; flex-direction: column; gap: 0.9rem;">
                  ${categories
                    .map((cat) => {
                      const pct = Math.min(100, Math.max(0, Math.round(Number(cat.completion_rate || 0))));
                      const scoreLbl = cat.average_score !== null && cat.average_score !== undefined ? `${Math.round(Number(cat.average_score))}%` : '-';
                      const catName = localizeCategoryName(cat.code, cat.name, isAr);
                      return `
                        <div>
                          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 4px; font-size: 0.88rem;">
                            <strong style="color: var(--text-heading);">${escapeHtml(catName)}</strong>
                            <span style="color: var(--text-muted); font-variant-numeric: tabular-nums; font-size: 0.82rem;">
                              ${cat.completed || 0}/${cat.total || 0} (${pct}%) • ${escapeHtml(tr('act_score_short', 'المتوسط:', 'Avg:'))} ${escapeHtml(scoreLbl)}
                            </span>
                          </div>
                          <div class="progress-bar-track">
                            <div class="progress-bar-fill fill-primary" style="width: ${pct}%;"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <!-- Behavior Breakdown by Type -->
        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 1rem;">
            📊 ${escapeHtml(tr('ana_beh_type_title', 'توزيع الملاحظات حسب نوع السلوك', 'Observations by Behavior Type'))}
          </h2>
          ${
            byType.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_beh_data', 'لا توجد ملاحظات سلوكية مسجلة في هذه الفترة.', 'No behavioral observations recorded in this period.'))}</p>`
              : `<div style="display: flex; flex-direction: column; gap: 0.9rem;">
                  ${byType
                    .map((bt) => {
                      const pct = Math.min(100, Math.max(0, Math.round(Number(bt.percentage || 0))));
                      const label = localizeBehaviorTypeName(bt.type, bt.name, isAr);
                      return `
                        <div>
                          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 4px; font-size: 0.88rem;">
                            <strong style="color: var(--text-heading);">${escapeHtml(label)}</strong>
                            <span style="color: var(--text-muted); font-variant-numeric: tabular-nums; font-size: 0.82rem;">
                              ${bt.count || 0} (${pct}%)
                            </span>
                          </div>
                          <div class="progress-bar-track">
                            <div class="progress-bar-fill fill-warning" style="width: ${pct}%;"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </section>

      <!-- Timelines Row -->
      <section class="responsive-split-grid" style="margin-bottom: 1.5rem;">
        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 1rem;">
            📅 ${escapeHtml(tr('ana_weekly_timeline', 'النشاط الأسبوعي ومتوسط الدرجات', 'Weekly Activity Completion Timeline'))}
          </h2>
          ${
            weeklyTimeline.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_timeline', 'لا توجد جلسات مكتملة كافية لعرض التسلسل الزمني.', 'Not enough completed sessions yet for a weekly timeline.'))}</p>`
              : `<div style="display: flex; flex-direction: column; gap: 0.75rem;">
                  ${weeklyTimeline
                    .map((wk) => {
                      const score = wk.avg_score !== null && wk.avg_score !== undefined ? Math.round(Number(wk.avg_score)) : 0;
                      return `
                        <div style="background: var(--surface-muted); border-radius: var(--radius-md); padding: 0.65rem 0.85rem;">
                          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 4px;">
                            <strong>${escapeHtml(wk.week_label || '')}</strong>
                            <span style="color: var(--text-muted); font-variant-numeric: tabular-nums;">
                              ${escapeHtml(isAr ? `${wk.completed_count || 0} نشاط مكتمل • المتوسط ${score}%` : `${wk.completed_count || 0} completed • Avg ${score}%`)}
                            </span>
                          </div>
                          <div class="progress-bar-track">
                            <div class="progress-bar-fill fill-success" style="width: ${Math.min(100, Math.max(0, score))}%;"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 1rem;">
            🌊 ${escapeHtml(tr('ana_intensity_timeline', 'تطور شدة السلوك عبر الأيام', 'Behavior Intensity Timeline'))}
          </h2>
          ${
            intensityTimeline.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_int_timeline', 'لا توجد قراءات يومية مسجلة في هذه الفترة.', 'No daily behavior logs available for this period.'))}</p>`
              : `<div style="display: flex; flex-direction: column; gap: 0.75rem;">
                  ${intensityTimeline
                    .map((row) => {
                      const avgInt = Number(row.avg_intensity || 0);
                      const pct = Math.min(100, Math.round((avgInt / 5) * 100));
                      const barClass = avgInt >= 3.5 ? 'fill-danger' : avgInt >= 2.3 ? 'fill-warning' : 'fill-success';
                      return `
                        <div style="background: var(--surface-muted); border-radius: var(--radius-md); padding: 0.65rem 0.85rem;">
                          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 4px;">
                            <strong>${escapeHtml(row.date_label || '')}</strong>
                            <span style="color: var(--text-muted); font-variant-numeric: tabular-nums;">
                              ${escapeHtml(isAr ? `${row.incident_count || 0} ملاحظة • الشدة ${avgInt.toFixed(1)}/5` : `${row.incident_count || 0} logs • Intensity ${avgInt.toFixed(1)}/5`)}
                            </span>
                          </div>
                          <div class="progress-bar-track">
                            <div class="progress-bar-fill ${barClass}" style="width: ${pct}%;"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </section>

      <!-- Top Triggers & Calming Interventions -->
      <section class="responsive-split-grid">
        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 0.85rem;">
            ⚡ ${escapeHtml(tr('ana_top_triggers', 'أبرز المحفزات المرصودة', 'Most Frequent Triggers'))}
          </h2>
          ${
            topTriggers.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_triggers', 'لم يتم توثيق محفزات متكررة بعد.', 'No recurring triggers documented yet.'))}</p>`
              : `<ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">
                  ${topTriggers
                    .map(
                      (item) => `
                    <li style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; background: var(--warning-soft); padding: 0.6rem 0.85rem; border-radius: var(--radius-sm);">
                      <span style="font-weight: 600; color: var(--text-heading);">${escapeHtml(item.trigger || '')}</span>
                      <span class="badge badge-warning" style="font-variant-numeric: tabular-nums;">${item.count || 0}</span>
                    </li>
                  `
                    )
                    .join('')}
                </ul>`
          }
        </div>

        <div class="card" style="margin-bottom: 0;">
          <h2 style="font-size: 1.12rem; font-weight: 700; margin-bottom: 0.85rem;">
            🌿 ${escapeHtml(tr('ana_top_interventions', 'أنجح استراتيجيات التهدئة', 'Effective Calming Strategies'))}
          </h2>
          ${
            topInterventions.length === 0
              ? `<p style="color: var(--text-muted); margin: 0;">${escapeHtml(tr('ana_no_interventions', 'لم يتم توثيق استراتيجيات تهدئة بعد.', 'No calming interventions documented yet.'))}</p>`
              : `<ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">
                  ${topInterventions
                    .map(
                      (item) => `
                    <li style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; background: var(--success-soft); padding: 0.6rem 0.85rem; border-radius: var(--radius-sm);">
                      <span style="font-weight: 600; color: var(--text-heading);">${escapeHtml(item.intervention || '')}</span>
                      <span class="badge badge-success" style="font-variant-numeric: tabular-nums;">${item.count || 0}</span>
                    </li>
                  `
                    )
                    .join('')}
                </ul>`
          }
        </div>
      </section>
    `;
  }
}

function getLocalizedTrend(trend, childName, aSum, bSum, isAr) {
  const status = (trend.status || 'STEADY').toUpperCase();
  const safeName = childName || (isAr ? 'الطفل' : 'Child');
  const rate = Math.round(Number(aSum.completion_rate || 0));
  const avg = aSum.average_score !== null && aSum.average_score !== undefined ? Math.round(Number(aSum.average_score)) : null;

  if (status === 'IMPROVING') {
    return {
      tone: 'improving',
      icon: '🌟',
      badgeClass: 'badge-success',
      label: tr('trend_improving', 'تقدم إيجابي ملحوظ', 'Improving Trend'),
      narrative: isAr
        ? `يُظهر ${safeName} مؤشراً تصاعدياً إيجابياً؛ نسبة إتمام الأنشطة ${rate}%${avg !== null ? ` بمتوسط إتقان ${avg}%` : ''} مع استقرار سلوكي مشجع.`
        : trend.narrative || `${safeName} is showing positive upward progress with a ${rate}% completion rate${avg !== null ? ` and ${avg}% average score` : ''}.`,
    };
  }
  if (status === 'NEEDS_ATTENTION') {
    return {
      tone: 'attention',
      icon: '🫶',
      badgeClass: 'badge-danger',
      label: tr('trend_attention', 'يتطلب دعماً إضافياً', 'Needs Additional Support'),
      narrative: isAr
        ? `لوحظ ارتفاع نسبي في التحديات السلوكية (${bSum.total_incidents || 0} ملاحظة) أو انخفاض في الإتمام (${rate}%)؛ يوصى بتبسيط المهام والتركيز على التهدئة الحسية.`
        : trend.narrative || `Recent logs indicate increased sensory/behavioral strain or lower completion (${rate}%). Consider gentler pacing and sensory supports.`,
    };
  }
  return {
    tone: 'steady',
    icon: '🧭',
    badgeClass: 'badge-primary',
    label: tr('trend_steady', 'مسار مستقر ومتوازن', 'Steady Progress'),
    narrative: isAr
      ? `يسير ${safeName} بوتيرة مستقرة؛ تم إنجاز ${aSum.total_completed || 0} نشاطاً بنسبة ${rate}% مع ${bSum.total_incidents || 0} ملاحظات سلوكية في هذه الفترة.`
      : trend.narrative || `${safeName} is maintaining steady routines with ${aSum.total_completed || 0} completed activities (${rate}%) during this window.`,
  };
}

function localizeCategoryName(code, fallback, isAr) {
  if (!isAr) return fallback || code || 'General';
  const map = {
    SOCIAL_SKILLS: 'المهارات الاجتماعية',
    COMMUNICATION: 'التواصل واللغة',
    SENSORY: 'التكامل الحسي',
    EMOTIONAL: 'التنظيم العاطفي',
    COGNITIVE: 'المهارات الإدراكية',
    MOTOR_SKILLS: 'المهارات الحركية',
    DAILY_LIVING: 'المهارات اليومية',
  };
  return map[(code || '').toUpperCase()] || fallback || code || 'عام';
}

function localizeBehaviorTypeName(code, fallback, isAr) {
  if (!isAr) return fallback || code || 'Other';
  const map = {
    SENSORY_OVERLOAD: 'فرط التحسس الحسي',
    MELTDOWN: 'نوبة انهيار حسي',
    TANTRUM: 'نوبة غضب',
    STIMMING: 'تحفيز ذاتي متكرر',
    ELOPEMENT: 'اندفاع / مغادرة المكان',
    AGGRESSION: 'سلوك عدواني',
    POSITIVE_ENGAGEMENT: 'تفاعل إيجابي',
    OTHER: 'سلوك آخر',
  };
  return map[(code || '').toUpperCase()] || fallback || code || 'أخرى';
}
