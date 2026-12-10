/**
 * Activity List Component
 * Bilingual (AR/EN), responsive catalog with live category/difficulty/keyword filtering.
 */

import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

export async function renderActivityListComponent(container) {
  let currentCategory = '';
  let currentDifficulty = '';
  let currentSearch = '';
  let allActivities = [];
  let availableCategories = [];

  container.innerHTML = `
    <div class="activity-library-view" style="animation: fadeIn 0.2s ease;">
      <div class="section-header-row" style="margin-bottom: var(--space-lg);">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
            <span style="font-size: 1.55rem;" aria-hidden="true">🧩</span>
            <h1 style="margin: 0; font-size: 1.55rem;">${escapeHtml(t('nav.activities'))}</h1>
          </div>
          <p style="margin: 0; font-size: 0.94rem;">${escapeHtml(t('hero.feat2_desc'))}</p>
        </div>
        <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
          <span class="badge badge-primary">${escapeHtml(t('common.active'))}</span>
          <button id="btn-open-create-activity" class="btn btn-primary btn-sm" type="button">
            <span>+ ${escapeHtml(i18n.isRTL() ? 'إضافة نشاط جديد' : 'Add New Activity')}</span>
          </button>
        </div>
      </div>

      <div class="card" style="padding: 1.15rem 1.25rem; margin-bottom: var(--space-lg);">
        <div class="filter-grid">
          <div style="position: relative;">
            <span style="position: absolute; inset-inline-start: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none;" aria-hidden="true">🔍</span>
            <input
              type="text"
              id="activity-search-input"
              class="form-input"
              placeholder="${escapeHtml(t('common.search_placeholder'))}"
              style="padding-inline-start: 38px;"
              autocomplete="off"
            >
          </div>

          <select id="activity-category-select" class="form-select">
            <option value="">${escapeHtml(t('activity.all_categories'))}</option>
          </select>

          <select id="activity-difficulty-select" class="form-select">
            <option value="">${escapeHtml(t('activity.all_difficulties'))}</option>
            <option value="EASY">${escapeHtml(t('activity.difficulty.easy'))}</option>
            <option value="MEDIUM">${escapeHtml(t('activity.difficulty.medium'))}</option>
            <option value="HARD">${escapeHtml(t('activity.difficulty.hard'))}</option>
          </select>

          <button id="activity-reset-filters-btn" class="btn btn-outline" type="button" style="white-space: nowrap;">
            ${escapeHtml(t('common.clear'))}
          </button>
        </div>

        <div id="category-pills-bar" style="margin-top: var(--space-md); padding-top: 0.85rem; border-top: 1px dashed #e2e8f0; display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <span style="font-size: 0.78rem; font-weight: 700; color: #64748b;">${escapeHtml(t('activity.quick_filter'))}</span>
          <button class="btn-filter-tab active" data-category="" type="button">${escapeHtml(t('common.all'))}</button>
        </div>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-md); font-size: 0.88rem; color: #64748b;">
        <div id="activity-counter-text">${escapeHtml(t('activity.loading_catalog'))}</div>
      </div>

      <div id="activity-cards-container" style="min-height: 220px;">
        <div class="activity-grid">
          ${[1, 2, 3, 4, 5, 6].map(() => `
            <div class="card" style="padding: 1.35rem;">
              <div style="height: 20px; width: 42%; background: #e2e8f0; border-radius: 6px; margin-bottom: 12px; animation: pulse 1.5s infinite;"></div>
              <div style="height: 24px; width: 85%; background: #e2e8f0; border-radius: 6px; margin-bottom: 12px; animation: pulse 1.5s infinite;"></div>
              <div style="height: 14px; width: 100%; background: #f1f5f9; border-radius: 6px; margin-bottom: 8px; animation: pulse 1.5s infinite;"></div>
              <div style="height: 14px; width: 72%; background: #f1f5f9; border-radius: 6px; margin-bottom: 16px; animation: pulse 1.5s infinite;"></div>
              <div style="height: 36px; width: 100%; background: #f1f5f9; border-radius: 8px; animation: pulse 1.5s infinite;"></div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  const searchInput = container.querySelector('#activity-search-input');
  const categorySelect = container.querySelector('#activity-category-select');
  const difficultySelect = container.querySelector('#activity-difficulty-select');
  const resetBtn = container.querySelector('#activity-reset-filters-btn');
  const pillsBar = container.querySelector('#category-pills-bar');
  const counterText = container.querySelector('#activity-counter-text');
  const cardsContainer = container.querySelector('#activity-cards-container');
  const createBtn = container.querySelector('#btn-open-create-activity');

  if (createBtn) {
    createBtn.addEventListener('click', () => openCreateActivityModal());
  }

  await fetchAndRenderActivities();

  let debounceTimeout = null;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      fetchAndRenderActivities();
    }, 280);
  });

  categorySelect.addEventListener('change', (e) => {
    currentCategory = e.target.value;
    updatePillsActiveState();
    fetchAndRenderActivities();
  });

  difficultySelect.addEventListener('change', (e) => {
    currentDifficulty = e.target.value;
    fetchAndRenderActivities();
  });

  resetBtn.addEventListener('click', () => {
    currentSearch = '';
    currentCategory = '';
    currentDifficulty = '';
    searchInput.value = '';
    categorySelect.value = '';
    difficultySelect.value = '';
    updatePillsActiveState();
    fetchAndRenderActivities();
  });

  async function fetchAndRenderActivities() {
    try {
      const response = await api.getActivities({
        category: currentCategory,
        difficulty: currentDifficulty,
        search: currentSearch,
      });

      if (response && response.success) {
        allActivities = response.data || [];
        if (response.meta?.available_categories && availableCategories.length === 0) {
          availableCategories = response.meta.available_categories;
          populateCategoryFilters(availableCategories);
        }
        renderActivityGrid(allActivities);
      } else {
        renderErrorState(t('common.error'));
      }
    } catch (err) {
      renderErrorState(err.message || t('common.error'));
    }
  }

  function populateCategoryFilters(categories) {
    categorySelect.innerHTML = `<option value="">${escapeHtml(t('activity.all_categories'))}</option>`;
    categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat.key;
      opt.textContent = `${cat.icon} ${i18n.isRTL() ? (cat.label_ar || cat.label) : cat.label}`;
      categorySelect.appendChild(opt);
    });

    pillsBar.innerHTML = `
      <span style="font-size: 0.78rem; font-weight: 700; color: #64748b;">${escapeHtml(t('activity.quick_filter'))}</span>
      <button class="btn-filter-tab ${currentCategory === '' ? 'active' : ''}" data-category="" type="button">${escapeHtml(t('common.all'))}</button>
    `;

    categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn-filter-tab ${currentCategory === cat.key ? 'active' : ''}`;
      btn.dataset.category = cat.key;
      btn.textContent = `${cat.icon} ${i18n.isRTL() ? (cat.label_ar || cat.label) : cat.label}`;
      btn.addEventListener('click', () => {
        currentCategory = cat.key;
        categorySelect.value = cat.key;
        updatePillsActiveState();
        fetchAndRenderActivities();
      });
      pillsBar.appendChild(btn);
    });

    pillsBar.querySelector('[data-category=""]')?.addEventListener('click', () => {
      currentCategory = '';
      categorySelect.value = '';
      updatePillsActiveState();
      fetchAndRenderActivities();
    });
  }

  function updatePillsActiveState() {
    pillsBar.querySelectorAll('.btn-filter-tab').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.category === currentCategory);
    });
  }

  function renderActivityGrid(activities) {
    const totalCount = activities.length;
    counterText.textContent = t('activity.showing_count', { count: totalCount });

    if (totalCount === 0) {
      cardsContainer.innerHTML = `
        <div class="empty-state-box">
          <div class="empty-state-icon" aria-hidden="true">🔍</div>
          <h3 class="empty-state-title">${escapeHtml(t('activity.empty_title'))}</h3>
          <p class="empty-state-text">${escapeHtml(t('activity.empty_desc'))}</p>
          ${(currentSearch || currentCategory || currentDifficulty) ? `
            <button id="empty-state-reset-btn" class="btn btn-primary" type="button">${escapeHtml(t('common.reset'))}</button>
          ` : ''}
        </div>
      `;
      cardsContainer.querySelector('#empty-state-reset-btn')?.addEventListener('click', () => resetBtn.click());
      return;
    }

    cardsContainer.innerHTML = `
      <div class="activity-grid">
        ${activities.map((act) => renderActivityCard(act)).join('')}
      </div>
    `;

    cardsContainer.querySelectorAll('.view-activity-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const actId = e.currentTarget.dataset.id;
        window.location.hash = `#/activities/${actId}`;
      });
    });
  }

  function renderActivityCard(activity) {
    let diffBadgeClass = 'badge-success';
    if (activity.difficulty === 'MEDIUM') diffBadgeClass = 'badge-warning';
    else if (activity.difficulty === 'HARD') diffBadgeClass = 'badge-purple';

    const diffKey = `activity.difficulty.${(activity.difficulty || 'EASY').toLowerCase()}`;
    const diffLabel = t(diffKey, activity.difficulty_display || activity.difficulty);
    const icon = activity.icon || '🧩';
    const categoryName = i18n.isRTL()
      ? (activity.category_ar || activity.category_display || activity.category)
      : (activity.category_display || activity.category);

    return `
      <article class="activity-card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-sm); gap: 8px; flex-wrap: wrap;">
          <span class="badge badge-neutral">
            <span aria-hidden="true">${icon}</span>
            <span>${escapeHtml(categoryName)}</span>
          </span>
          <span class="badge ${diffBadgeClass}">${escapeHtml(diffLabel)}</span>
        </div>

        <h2 style="margin: 0 0 8px 0; font-size: 1.12rem; font-weight: 700; line-height: 1.4;">
          ${escapeHtml(activity.title)}
        </h2>

        <p style="margin: 0 0 1rem 0; font-size: 0.88rem; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
          ${escapeHtml(activity.description)}
        </p>

        <div style="background: #f8fafc; border-radius: 10px; padding: 10px 12px; margin-bottom: 1rem; border-inline-start: 3px solid var(--color-primary);">
          <div style="font-size: 0.76rem; font-weight: 700; color: #334155; margin-bottom: 2px;">
            🎯 ${escapeHtml(t('activity.expected_outcomes'))}
          </div>
          <div style="font-size: 0.82rem; color: #475569; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
            ${escapeHtml(activity.learning_objectives)}
          </div>
        </div>

        <div style="margin-top: auto; padding-top: 0.75rem; border-top: 1px solid #f1f5f9;">
          <button class="btn btn-secondary btn-block view-activity-btn" data-id="${activity.id}" type="button" style="padding: 8px 12px; font-size: 0.88rem;">
            <span>${escapeHtml(t('common.details'))}</span>
            <span aria-hidden="true">${i18n.isRTL() ? '←' : '→'}</span>
          </button>
        </div>
      </article>
    `;
  }

  function renderErrorState(errorMessage) {
    cardsContainer.innerHTML = `
      <div class="empty-state-box" style="border-color: #fecaca;">
        <div class="empty-state-icon" aria-hidden="true">⚠️</div>
        <h3 class="empty-state-title" style="color: var(--color-danger);">${escapeHtml(t('common.error'))}</h3>
        <p class="empty-state-text">${escapeHtml(errorMessage)}</p>
        <button id="error-retry-btn" class="btn btn-primary" type="button">${escapeHtml(t('common.retry'))}</button>
      </div>
    `;
    cardsContainer.querySelector('#error-retry-btn')?.addEventListener('click', fetchAndRenderActivities);
  }

  function openCreateActivityModal() {
    const isAr = i18n.isRTL();
    const existing = document.getElementById('create-activity-modal');
    if (existing) existing.remove();

    const defaultCategories = [
      { key: 'SENSORY', label: 'Sensory Regulation', label_ar: 'التنظيم الحسي', icon: '🌈' },
      { key: 'COMMUNICATION', label: 'Communication & Language', label_ar: 'التواصل واللغة', icon: '💬' },
      { key: 'SOCIAL', label: 'Social Interaction', label_ar: 'التفاعل الاجتماعي', icon: '🤝' },
      { key: 'MOTOR', label: 'Motor Skills', label_ar: 'المهارات الحركية', icon: '🏃' },
      { key: 'COGNITIVE', label: 'Cognitive & Problem Solving', label_ar: 'المهارات الإدراكية', icon: '🧩' },
      { key: 'DAILY_LIVING', label: 'Daily Living Routines', label_ar: 'أنشطة الحياة اليومية', icon: '☀️' },
    ];
    const cats = availableCategories.length > 0 ? availableCategories : defaultCategories;

    const overlay = document.createElement('div');
    overlay.id = 'create-activity-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'create-act-modal-title');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 600px;">
        <div class="modal-header">
          <h2 id="create-act-modal-title" class="modal-title">
            <span aria-hidden="true">🧩</span>
            <span>${escapeHtml(isAr ? 'إضافة نشاط جديد إلى بنك الأنشطة' : 'Add New Activity to Library')}</span>
          </h2>
          <button type="button" class="modal-close-btn" id="btn-close-create-act" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
        </div>

        <form id="create-activity-form" novalidate>
          <div class="modal-body">
            <div id="create-act-alert" aria-live="polite"></div>

            <div class="form-group">
              <label for="new-act-title" class="form-label">${escapeHtml(isAr ? 'عنوان النشاط' : 'Activity Title')} <span class="required">*</span></label>
              <input
                type="text"
                id="new-act-title"
                class="form-input"
                required
                maxlength="255"
                placeholder="${escapeHtml(isAr ? 'مثال: فرز المكعبات الملونة بهدوء' : 'e.g., Calm Color Block Sorting')}"
              />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="new-act-category" class="form-label">${escapeHtml(isAr ? 'المجال التنموي' : 'Category')} <span class="required">*</span></label>
                <select id="new-act-category" class="form-select" required>
                  ${cats.map((c) => `<option value="${escapeHtml(c.key)}">${escapeHtml(`${c.icon || '🧩'} ${isAr ? (c.label_ar || c.label) : c.label}`)}</option>`).join('')}
                </select>
              </div>

              <div class="form-group">
                <label for="new-act-difficulty" class="form-label">${escapeHtml(isAr ? 'مستوى الصعوبة' : 'Difficulty Level')} <span class="required">*</span></label>
                <select id="new-act-difficulty" class="form-select" required>
                  <option value="EASY">${escapeHtml(t('activity.difficulty.easy'))}</option>
                  <option value="MEDIUM">${escapeHtml(t('activity.difficulty.medium'))}</option>
                  <option value="HARD">${escapeHtml(t('activity.difficulty.hard'))}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="new-act-desc" class="form-label">${escapeHtml(isAr ? 'وصف النشاط وخطوات التنفيذ' : 'Description & Instructions')} <span class="required">*</span></label>
              <textarea
                id="new-act-desc"
                class="form-textarea"
                rows="4"
                required
                placeholder="${escapeHtml(isAr ? 'اشرح خطوات تنفيذ النشاط بوضوح (10 أحرف على الأقل)...' : 'Provide clear step-by-step instructions (at least 10 characters)...')}"
              ></textarea>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="new-act-objectives" class="form-label">${escapeHtml(isAr ? 'الأهداف التعليمية والمهارات المستهدفة' : 'Learning Objectives')} <span class="required">*</span></label>
              <textarea
                id="new-act-objectives"
                class="form-textarea"
                rows="3"
                required
                placeholder="${escapeHtml(isAr ? 'مثال: تنمية الانتباه البصري والتمييز اللوني والهدوء الحسي...' : 'e.g., Improve visual attention, color matching, and calm focus...')}"
              ></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="btn-cancel-create-act">${escapeHtml(t('common.cancel'))}</button>
            <button type="submit" class="btn btn-primary" id="btn-submit-create-act">
              💾 ${escapeHtml(isAr ? 'حفظ النشاط في البنك' : 'Save Activity')}
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(
      overlay,
      null,
      [overlay.querySelector('#btn-close-create-act'), overlay.querySelector('#btn-cancel-create-act')]
    );

    setTimeout(() => overlay.querySelector('#new-act-title')?.focus(), 80);

    const form = overlay.querySelector('#create-activity-form');
    const alertBox = overlay.querySelector('#create-act-alert');
    const submitBtn = overlay.querySelector('#btn-submit-create-act');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';

      const title = overlay.querySelector('#new-act-title').value.trim();
      const category = overlay.querySelector('#new-act-category').value;
      const difficulty = overlay.querySelector('#new-act-difficulty').value;
      const description = overlay.querySelector('#new-act-desc').value.trim();
      const learningObjectives = overlay.querySelector('#new-act-objectives').value.trim();

      if (title.length < 3) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(isAr ? 'يجب أن يكون عنوان النشاط 3 أحرف على الأقل.' : 'Activity title must be at least 3 characters.')}</div>`;
        return;
      }
      if (description.length < 10) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(isAr ? 'يجب أن يكون وصف النشاط 10 أحرف على الأقل.' : 'Activity description must be at least 10 characters.')}</div>`;
        return;
      }
      if (learningObjectives.length < 5) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(isAr ? 'يجب كتابة الأهداف التعليمية (5 أحرف على الأقل).' : 'Learning objectives must be at least 5 characters.')}</div>`;
        return;
      }

      const origHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(t('common.saving'))}`;

      try {
        const res = await api.createActivity({
          title,
          category,
          difficulty,
          description,
          learning_objectives: learningObjectives,
        });
        if (res.success && res.data) {
          dismiss();
          showToast(isAr ? 'تمت إضافة النشاط الجديد إلى بنك الأنشطة بنجاح!' : 'New activity added to library!', 'success');
          await fetchAndRenderActivities();
        } else {
          const msg = res.error?.message || (isAr ? 'تعذر إضافة النشاط.' : 'Failed to create activity.');
          alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(msg)}</div>`;
        }
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || t('common.error'))}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    });
  }
}
