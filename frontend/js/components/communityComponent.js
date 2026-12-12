/**
 * Parent Peer Support Community Component
 * Fixed: Create/Edit Post & Thread Reply modals now open centered in the viewport
 * on a crisp white .modal-card (.modal-overlay) instead of rendering below the feed.
 * Full bilingual AR/EN support + logical RTL/LTR alignment.
 */
import { api } from '../api.js?v=20261207_v9';
import { i18n, t } from '../i18n.js?v=20261207_v9';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261207_v9';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function renderCommunityComponent(container) {
  let activeCategory = '';
  let searchQuery = '';
  let posts = [];
  let categories = [];

  container.innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <span class="spinner" aria-hidden="true"></span>
      <p style="margin-top: 1rem; color: var(--text-muted);">${escapeHtml(tr('comm_loading', 'جارٍ تحميل مجتمع أولياء الأمور...', 'Loading Parent Support Community...'))}</p>
    </div>
  `;

  try {
    const catRes = await api.getCommunityCategories();
    if (catRes.success && Array.isArray(catRes.data)) {
      categories = catRes.data;
    }
    renderLayout();
    await loadPosts();
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error">
        <strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(err.message || tr('comm_load_err', 'تعذر تحميل صفحة المجتمع.', 'Unable to load community discussions.'))}
      </div>
    `;
  }

  function localizeCategory(code, fallbackLabel) {
    const isAr = i18n.getLang() === 'ar';
    const c = (code || '').toUpperCase();
    if (isAr) {
      const arMap = {
        SENSORY: 'النصائح الحسية',
        EDUCATION: 'التعليم والتدخل المبكر',
        DAILY_ROUTINES: 'الروتين اليومي',
        SLEEP: 'النوم والراحة',
        COMMUNICATION: 'التواصل واللغة',
        MILESTONES: 'النجاحات والإنجازات',
        GENERAL: 'نقاش عام',
      };
      return arMap[c] || fallbackLabel || code;
    }
    return fallbackLabel || code;
  }

  function renderLayout() {
    container.innerHTML = `
      <div class="community-page">
        <div class="page-header" style="margin-bottom: 1.5rem;">
          <div class="page-header-meta">
            <h1><span aria-hidden="true">💬</span> ${escapeHtml(tr('comm_title', 'مجتمع الدعم الأسري والتربوي', 'Parent Support Community'))}</h1>
            <p>${escapeHtml(tr('comm_subtitle', 'مساحة آمنة ومحترمة لتبادل الخبرات اليومية واستراتيجيات الرعاية بين الأسر والأخصائيين.', 'A welcoming space to share practical strategies, questions, and supportive encouragement.'))}</p>
          </div>
          <div class="page-header-actions">
            <button id="btn-new-post" type="button" class="btn btn-primary">
              ✍️ ${escapeHtml(tr('comm_new_post_btn', 'مشاركة موضوع جديد', 'New Discussion'))}
            </button>
          </div>
        </div>

        <!-- Category Filters & Search -->
        <section class="card" style="margin-bottom: 1.25rem; padding: 1rem 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.85rem;">
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;" role="group" aria-label="${escapeHtml(tr('comm_categories_lbl', 'التصنيفات', 'Categories'))}">
              <button type="button" class="btn-filter-tab ${activeCategory === '' ? 'active' : ''}" data-cat="">
                🌍 ${escapeHtml(tr('comm_all_topics', 'جميع المواضيع', 'All Topics'))}
              </button>
              ${categories
                .map(
                  (c) => `
              <button type="button" class="btn-filter-tab ${activeCategory === c.name ? 'active' : ''}" data-cat="${escapeHtml(c.name)}">
                ${escapeHtml(localizeCategory(c.name))}
                <span class="category-count">(${c.posts_count || 0})</span>
              </button>
              `
                )
                .join('')}
            </div>

            <div class="search-input-wrap" style="min-width: 240px; flex: 1; max-width: 340px;">
              <input
                type="search"
                id="comm-search-input"
                class="form-input"
                value="${escapeHtml(searchQuery)}"
                placeholder="${escapeHtml(tr('comm_search_placeholder', 'ابحث في المواضيع والتعليقات...', 'Search discussions...'))}"
                style="padding-inline-start: 2.35rem;"
              />
              <span class="search-icon" aria-hidden="true">🔍</span>
            </div>
          </div>
        </section>

        <!-- Community Guidelines Banner -->
        <div class="card card-accent-teal" style="margin-bottom: 1.5rem; background: var(--secondary-soft); padding: 0.9rem 1.15rem;">
          <div style="font-size: 0.88rem; color: var(--text-heading); line-height: 1.55;">
            <strong>🤝 ${escapeHtml(tr('comm_guidelines_title', 'إرشادات المجتمع الآمن:', 'Respectful Community Guidelines:'))}</strong>
            ${escapeHtml(tr('comm_guidelines_desc', 'نرحب بتجاربكم ونصائحكم الواقعية بلطف واحترام. يُحظر التشخيص الطبي أو الترويج لعلاجات غير معتمدة.', 'Share lived wisdom with kindness and privacy. Medical prescribing or unverified commercial cures are prohibited.'))}
          </div>
        </div>

        <div id="community-feed-container">
          <div class="loading-placeholder" style="padding: 2rem;">
            <span class="spinner-inline" aria-hidden="true"></span>
            <span>${escapeHtml(tr('comm_loading_feed', 'جارٍ تحميل المشاركات...', 'Loading discussions...'))}</span>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-cat');
        container.querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadPosts();
      });
    });

    let debounceTimer = null;
    const searchInput = container.querySelector('#comm-search-input');
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchQuery = searchInput.value.trim();
        loadPosts();
      }, 300);
    });

    container.querySelector('#btn-new-post').addEventListener('click', () => openPostModal());
  }

  async function loadPosts() {
    const feed = container.querySelector('#community-feed-container');
    if (!feed) return;
    feed.innerHTML = `
      <div class="loading-placeholder" style="padding: 2rem;">
        <span class="spinner-inline" aria-hidden="true"></span>
        <span>${escapeHtml(tr('comm_loading_feed', 'جارٍ تحميل المشاركات...', 'Loading discussions...'))}</span>
      </div>
    `;

    try {
      const res = await api.getCommunityPosts({
        category: activeCategory,
        search: searchQuery,
      });

      if (res.success && Array.isArray(res.data)) {
        posts = res.data;
        renderFeed(feed);
      } else {
        feed.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('comm_load_err', 'تعذر تحميل المشاركات.', 'Failed to load community posts.'))}</div>`;
      }
    } catch (err) {
      feed.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('comm_load_err', 'تعذر تحميل المشاركات.', 'Error loading feed.'))}</div>`;
    }
  }

  function renderFeed(feed) {
    if (posts.length === 0) {
      feed.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💭</div>
          <h2>${escapeHtml(tr('comm_empty_title', 'لا توجد مشاركات مطابقة بعد', 'No Discussions Found'))}</h2>
          <p>${escapeHtml(tr('comm_empty_desc', 'كن أول من يطرح سؤالاً أو يشارك تجربة مفيدة مع بقية الأسر.', 'Be the first to share a helpful strategy or start a supportive thread.'))}</p>
          <button id="btn-empty-new-post" type="button" class="btn btn-primary">✍️ ${escapeHtml(tr('comm_new_post_btn', 'مشاركة موضوع جديد', 'Start a Discussion'))}</button>
        </div>
      `;
      feed.querySelector('#btn-empty-new-post')?.addEventListener('click', () => openPostModal());
      return;
    }

    feed.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 1rem;">
        ${posts.map(renderPostCard).join('')}
      </div>
    `;

    feed.querySelectorAll('.btn-open-thread').forEach((el) => {
      el.addEventListener('click', () => {
        const postId = Number(el.getAttribute('data-post-id'));
        openPostDetailModal(postId);
      });
    });

    feed.querySelectorAll('.btn-edit-post').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const postId = Number(el.getAttribute('data-post-id'));
        const postObj = posts.find((p) => p.id === postId);
        if (postObj) openPostModal(postObj);
      });
    });

    feed.querySelectorAll('.btn-delete-post').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const postId = Number(el.getAttribute('data-post-id'));
        confirmDeletePost(postId);
      });
    });
  }

  function renderPostCard(p) {
    const isSpecialist = (p.author_role || '').toUpperCase() === 'SPECIALIST';
    const roleBadge = isSpecialist
      ? `<span class="badge badge-success">🩺 ${escapeHtml(tr('comm_verified_spec', 'أخصائي معتمد', 'Verified Specialist'))}</span>`
      : `<span class="badge badge-neutral">👨‍👩‍👧 ${escapeHtml(tr('role_parent', 'ولي أمر', 'Parent'))}</span>`;
    const authorName = p.author_name || tr('comm_anon_member', 'عضو المجتمع', 'Member');
    const preview = p.content ? (p.content.length > 260 ? `${p.content.slice(0, 260)}...` : p.content) : '';

    return `
      <article class="card" style="margin-bottom: 0; border-inline-start: 4px solid ${isSpecialist ? 'var(--secondary)' : 'var(--primary)'};">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.65rem;">
          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
            <div class="child-avatar" style="width: 38px; height: 38px; font-size: 1rem;" aria-hidden="true">
              ${escapeHtml(authorName[0] ? authorName[0].toUpperCase() : '👤')}
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <strong style="color: var(--text-heading); font-size: 0.96rem;">${escapeHtml(authorName)}</strong>
                ${roleBadge}
              </div>
              <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(i18n.formatDateTime(p.created_at))}</div>
            </div>
          </div>

          <span class="badge badge-primary">${escapeHtml(localizeCategory(p.category, p.category_display))}</span>
        </div>

        <h3 style="font-size: 1.15rem; font-weight: 800; margin-bottom: 0.45rem;">
          <button type="button" class="btn-open-thread" data-post-id="${p.id}" style="background: none; border: none; padding: 0; font: inherit; font-weight: 800; color: var(--text-heading); text-align: start; cursor: pointer;">
            ${escapeHtml(p.title)}
          </button>
        </h3>

        <p style="font-size: 0.94rem; color: var(--text-body); line-height: 1.6; margin-bottom: 0.95rem; white-space: pre-line;">
          ${escapeHtml(preview)}
        </p>

        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem; border-top: 1px solid var(--border); padding-top: 0.75rem;">
          <button type="button" class="btn btn-outline btn-sm btn-open-thread" data-post-id="${p.id}">
            💬 ${p.comment_count || 0} ${escapeHtml(tr('comm_replies_word', 'ردود • عرض والمشاركة بالرد', 'Replies • Open & Reply'))}
          </button>

          ${
            p.is_author
              ? `
            <div style="display: flex; gap: 6px;">
              <button type="button" class="btn btn-outline btn-sm btn-edit-post" data-post-id="${p.id}">✏️ ${escapeHtml(t('edit'))}</button>
              <button type="button" class="btn btn-danger-outline btn-sm btn-delete-post" data-post-id="${p.id}">🗑️</button>
            </div>
          `
              : ''
          }
        </div>
      </article>
    `;
  }

  function openPostModal(editPost = null) {
    const isEdit = Boolean(editPost);
    const modalId = 'community-post-modal';
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = modalId;
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'comm-post-modal-title');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 640px;">
        <div class="modal-header">
          <h2 id="comm-post-modal-title" class="modal-title">
            ✍️ ${escapeHtml(isEdit ? tr('comm_edit_modal_title', 'تعديل المشاركة', 'Edit Discussion') : tr('comm_new_modal_title', 'كتابة مشاركة جديدة في المجتمع', 'Start a New Community Discussion'))}
          </h2>
          <button type="button" class="modal-close-btn" id="btn-close-post-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>

        <form id="comm-post-form" novalidate>
          <div class="modal-body">
            <div id="comm-post-alert" aria-live="polite"></div>

            <div class="form-group">
              <label for="post-category-input">${escapeHtml(tr('comm_field_cat', 'التصنيف', 'Topic Category'))} <span class="required">*</span></label>
              <select id="post-category-input" class="form-select" required>
                ${categories
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.name)}" ${(editPost?.category || categories[0]?.name) === c.name ? 'selected' : ''}>${escapeHtml(c.name)} (${c.posts_count || 0})</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="form-group">
              <label for="post-title-input">${escapeHtml(tr('comm_field_title', 'عنوان الموضوع', 'Discussion Title'))} <span class="required">*</span></label>
              <input
                type="text"
                id="post-title-input"
                class="form-input"
                required
                maxlength="200"
                placeholder="${escapeHtml(tr('comm_title_placeholder', 'مثال: نصائح مفيدة لتخفيف التوتر في السوبرماركت؟', 'e.g., Helpful strategies for noisy grocery store trips?'))}"
                value="${editPost ? escapeHtml(editPost.title) : ''}"
              />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="post-content-input">${escapeHtml(tr('comm_field_content', 'نص المشاركة والتفاصيل', 'Your Experience or Question'))} <span class="required">*</span></label>
              <textarea
                id="post-content-input"
                class="form-textarea"
                rows="6"
                required
                placeholder="${escapeHtml(tr('comm_content_placeholder', 'اكتب سؤالك أو شاركنا تجربة ساعدت طفلك في حياته اليومية...', 'Share your context, what worked for your child, or ask peers for supportive tips...'))}"
              >${editPost ? escapeHtml(editPost.content) : ''}</textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="btn-cancel-post-modal">${escapeHtml(t('cancel'))}</button>
            <button type="submit" class="btn btn-primary" id="btn-submit-post-modal">
              ${escapeHtml(isEdit ? tr('save_changes', 'حفظ التعديلات', 'Save Changes') : tr('comm_publish_btn', 'نشر الموضوع', 'Publish Discussion'))}
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-post-modal').addEventListener('click', dismiss);
    overlay.querySelector('#btn-cancel-post-modal').addEventListener('click', dismiss);
    setTimeout(() => overlay.querySelector('#post-title-input')?.focus(), 80);

    const form = overlay.querySelector('#comm-post-form');
    const submitBtn = overlay.querySelector('#btn-submit-post-modal');
    const alertBox = overlay.querySelector('#comm-post-alert');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';

      const categoryVal = overlay.querySelector('#post-category-input').value;
      const titleVal = overlay.querySelector('#post-title-input').value.trim();
      const contentVal = overlay.querySelector('#post-content-input').value.trim();

      if (titleVal.length < 3 || contentVal.length < 5) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(tr('comm_err_validation', 'يرجى إدخال عنوان واضح ومحتوى لا يقل عن 5 أحرف.', 'Please enter a descriptive title and at least 5 characters of content.'))}</div>`;
        return;
      }

      const origHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('saving', 'جارٍ النشر...', 'Publishing...'))}`;

      try {
        const payload = { category: categoryVal, title: titleVal, content: contentVal };
        const res = isEdit
          ? await api.updateCommunityPost(editPost.id, payload)
          : await api.createCommunityPost(payload);

        if (res.success) {
          dismiss();
          showToast(
            isEdit
              ? tr('comm_post_updated', 'تم تحديث المشاركة بنجاح.', 'Discussion updated!')
              : tr('comm_post_created', 'تم نشر المشاركة في المجتمع بنجاح.', 'Discussion published!'),
            'success'
          );
          await loadPosts();
        } else {
          alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('comm_save_err', 'تعذر حفظ المشاركة.', 'Failed to save discussion.'))}</div>`;
        }
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('comm_save_err', 'حدث خطأ أثناء الحفظ.', 'Error saving discussion.'))}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    });
  }

  async function openPostDetailModal(postId) {
    const modalId = 'community-thread-modal';
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = modalId;
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'comm-thread-modal-title');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 720px;">
        <div class="modal-header">
          <h2 id="comm-thread-modal-title" class="modal-title">💬 ${escapeHtml(tr('comm_thread_title', 'تفاصيل الموضوع والردود', 'Discussion Thread & Replies'))}</h2>
          <button type="button" class="modal-close-btn" id="btn-close-thread-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>
        <div class="modal-body" id="thread-modal-body">
          <div class="loading-placeholder" style="padding: 2rem;">
            <span class="spinner-inline" aria-hidden="true"></span>
            <span>${escapeHtml(tr('loading', 'جارٍ التحميل...', 'Loading discussion...'))}</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);
    overlay.querySelector('#btn-close-thread-modal').addEventListener('click', dismiss);

    const body = overlay.querySelector('#thread-modal-body');

    async function renderThread() {
      try {
        const res = await api.getCommunityPost(postId);
        if (!res.success || !res.data) {
          body.innerHTML = `<div class="alert alert-error">${escapeHtml(res.error?.message || tr('comm_thread_err', 'تعذر تحميل الموضوع.', 'Could not load discussion.'))}</div>`;
          return;
        }
        const post = res.data;
        const comments = Array.isArray(post.comments) ? post.comments : [];
        const isSpec = (post.author_role || '').toUpperCase() === 'SPECIALIST';

        body.innerHTML = `
          <div style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 1.15rem; margin-bottom: 1.25rem;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.55rem;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <strong>${escapeHtml(post.author_name || '')}</strong>
                ${isSpec ? `<span class="badge badge-success">🩺 ${escapeHtml(tr('comm_verified_spec', 'أخصائي معتمد', 'Verified Specialist'))}</span>` : `<span class="badge badge-neutral">👨‍👩‍👧 ${escapeHtml(tr('role_parent', 'ولي أمر', 'Parent'))}</span>`}
              </div>
              <span class="badge badge-primary">${escapeHtml(localizeCategory(post.category, post.category_display))}</span>
            </div>

            <h3 style="font-size: 1.22rem; font-weight: 800; margin-bottom: 0.55rem;">${escapeHtml(post.title)}</h3>
            <p style="font-size: 0.95rem; line-height: 1.7; color: var(--text-body); white-space: pre-wrap; margin-bottom: 0.5rem;">${escapeHtml(post.content)}</p>
            <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(i18n.formatDateTime(post.created_at))}</div>
          </div>

          <div style="margin-bottom: 1.25rem;">
            <h4 style="font-size: 0.98rem; font-weight: 700; margin-bottom: 0.75rem;">
              💬 ${escapeHtml(tr('comm_replies_heading', 'الردود والتعليقات', 'Peer & Specialist Replies'))} (${comments.length})
            </h4>

            ${
              comments.length === 0
                ? `<p style="color: var(--text-muted); font-size: 0.88rem; margin: 0;">${escapeHtml(tr('comm_no_replies', 'لا توجد ردود بعد. شارك برأيك الداعم أدناه.', 'No replies yet. Share a supportive reply below.'))}</p>`
                : `<div style="display: flex; flex-direction: column; gap: 0.65rem;">
                    ${comments
                      .map((c) => {
                        const cSpec = (c.author_role || '').toUpperCase() === 'SPECIALIST';
                        return `
                          <div style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; border-inline-start: 3px solid ${cSpec ? 'var(--secondary)' : 'var(--border)'};">
                            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.35rem;">
                              <div style="display: flex; align-items: center; gap: 6px;">
                                <strong style="font-size: 0.9rem;">${escapeHtml(c.author_name || '')}</strong>
                                ${cSpec ? `<span class="badge badge-success">🩺 ${escapeHtml(tr('comm_verified_spec', 'أخصائي', 'Specialist'))}</span>` : ''}
                              </div>
                              <div style="display: flex; align-items: center; gap: 8px;">
                                <span style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(i18n.formatDateTime(c.created_at))}</span>
                                ${c.is_author ? `<button type="button" class="btn btn-danger-outline btn-sm btn-del-comment" data-cid="${c.id}" aria-label="${escapeHtml(t('delete'))}">🗑️</button>` : ''}
                              </div>
                            </div>
                            <p style="margin: 0; font-size: 0.92rem; line-height: 1.55; color: var(--text-body); white-space: pre-wrap;">${escapeHtml(c.content)}</p>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>

          <form id="comm-reply-form" style="background: var(--surface-muted); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 1rem;" novalidate>
            <div id="reply-alert-area" aria-live="polite"></div>
            <div class="form-group" style="margin-bottom: 0.75rem;">
              <label for="reply-content-input">${escapeHtml(tr('comm_write_reply_lbl', 'أضف رداً أو نصيحة داعمة', 'Write a Supportive Reply'))}</label>
              <textarea
                id="reply-content-input"
                class="form-textarea"
                rows="3"
                required
                placeholder="${escapeHtml(tr('comm_reply_placeholder', 'اكتب تعليقك أو تجربتك المفيدة هنا...', 'Share encouragement, a helpful tip, or a follow-up note...'))}"
              ></textarea>
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px;">
              <button type="submit" id="btn-submit-reply" class="btn btn-primary btn-sm">
                📨 ${escapeHtml(tr('comm_send_reply_btn', 'إرسال الرد', 'Post Reply'))}
              </button>
            </div>
          </form>
        `;

        body.querySelectorAll('.btn-del-comment').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!btn.dataset.confirmed) {
              btn.dataset.confirmed = 'true';
              btn.classList.remove('btn-danger-outline');
              btn.classList.add('btn-danger');
              btn.textContent = tr('confirm', 'تأكيد؟', 'Confirm?');
              return;
            }
            const cid = Number(btn.getAttribute('data-cid'));
            await api.deleteCommunityComment(cid);
            showToast(tr('comm_reply_deleted', 'تم حذف التعليق.', 'Reply removed.'), 'success');
            await renderThread();
            await loadPosts();
          });
        });

        const replyForm = body.querySelector('#comm-reply-form');
        const replyAlert = body.querySelector('#reply-alert-area');
        const replyBtn = body.querySelector('#btn-submit-reply');

        replyForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          replyAlert.innerHTML = '';
          const txt = body.querySelector('#reply-content-input').value.trim();
          if (txt.length < 2) {
            replyAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(tr('comm_reply_short', 'يرجى كتابة رد لا يقل عن حرفين.', 'Please enter a reply.'))}</div>`;
            return;
          }

          replyBtn.disabled = true;
          try {
            const cRes = await api.createCommunityComment(postId, txt);
            if (cRes.success) {
              showToast(tr('comm_reply_ok', 'تم نشر ردك بنجاح.', 'Reply posted!'), 'success');
              await renderThread();
              await loadPosts();
            } else {
              replyAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(cRes.error?.message || tr('comm_reply_err', 'تعذر إرسال الرد.', 'Failed to post reply.'))}</div>`;
            }
          } catch (err) {
            replyAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('comm_reply_err', 'حدث خطأ أثناء الإرسال.', 'Error posting reply.'))}</div>`;
          } finally {
            replyBtn.disabled = false;
          }
        });
      } catch (err) {
        body.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('comm_thread_err', 'تعذر تحميل الموضوع.', 'Error loading thread.'))}</div>`;
      }
    }

    await renderThread();
  }

  function confirmDeletePost(postId) {
    const existing = document.getElementById('confirm-post-del-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'confirm-post-del-modal';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    overlay.innerHTML = `
      <div class="modal-card" style="max-width: 440px;">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(tr('comm_confirm_del_title', 'حذف المشاركة', 'Delete Discussion'))}</h3>
          <button type="button" class="modal-close-btn" id="btn-close-post-del" aria-label="${escapeHtml(t('close'))}">&times;</button>
        </div>
        <div class="modal-body">
          <p style="margin: 0;">${escapeHtml(tr('comm_confirm_del_msg', 'هل أنت متأكد من حذف هذه المشاركة وجميع الردود المرتبطة بها؟', 'Are you sure you want to delete this discussion and its replies?'))}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-post-del">${escapeHtml(t('cancel'))}</button>
          <button type="button" class="btn btn-danger" id="btn-accept-post-del">${escapeHtml(t('delete'))}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('visible'));
    const dismiss = attachModalDismiss(overlay);

    overlay.querySelector('#btn-close-post-del').addEventListener('click', dismiss);
    overlay.querySelector('#btn-cancel-post-del').addEventListener('click', dismiss);
    overlay.querySelector('#btn-accept-post-del').addEventListener('click', async () => {
      dismiss();
      try {
        await api.deleteCommunityPost(postId);
        showToast(tr('comm_post_deleted', 'تم حذف المشاركة.', 'Discussion deleted.'), 'success');
        await loadPosts();
      } catch (err) {
        showToast(err.message || tr('comm_del_err', 'تعذر حذف المشاركة.', 'Failed to delete discussion.'), 'error');
      }
    });
  }
}
