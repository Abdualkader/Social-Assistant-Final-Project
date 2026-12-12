/**
 * Social Assistant Platform - Client-side Router & Core Views
 * Complete bilingual (Arabic RTL / English LTR) support, modern sensory-friendly UI,
 * real database-computed dashboard widgets, and responsive layout across all viewports.
 */

import { api } from './api.js?v=20261211_v10';
import { i18n, t } from './i18n.js?v=20261211_v10';
import { escapeHtml, showToast } from './ui.js?v=20261211_v10';
import { renderProfileComponent } from './components/profileComponent.js?v=20261211_v10';
import { renderChildListComponent } from './components/childListComponent.js?v=20261211_v10';
import { renderChildDetailsComponent } from './components/childDetailsComponent.js?v=20261211_v10';
import { openChildModal } from './components/childFormComponent.js?v=20261211_v10';
import { renderActivityListComponent } from './components/activityListComponent.js?v=20261211_v10';
import { renderActivityDetailsComponent } from './components/activityDetailsComponent.js?v=20261211_v10';
import { renderAIAssistantComponent } from './components/aiAssistantComponent.js?v=20261211_v10';
import { renderBehaviorComponent } from './components/behaviorComponent.js?v=20261211_v10';
import { openBehaviorLogModal } from './components/behaviorLogModal.js?v=20261211_v10';
import { renderAnalyticsComponent } from './components/analyticsComponent.js?v=20261211_v10';
import { renderReportsComponent } from './components/reportsComponent.js?v=20261211_v10';
import { renderSpecialistDashboardComponent } from './components/specialistDashboardComponent.js?v=20261211_v10';
import { renderCommunityComponent } from './components/communityComponent.js?v=20261211_v10';

export const routes = {
  '/': renderHomeView,
  '/dashboard': (app) => renderDashboardView(app, { tab: 'overview' }),
  '/children': (app) => renderDashboardView(app, { tab: 'children' }),
  '/profile': (app) => renderDashboardView(app, { tab: 'profile' }),
  '/activities': (app) => renderDashboardView(app, { tab: 'activities' }),
  '/behavior': (app) => renderDashboardView(app, { tab: 'behavior' }),
  '/assistant': (app) => renderDashboardView(app, { tab: 'assistant' }),
  '/ai': (app) => renderDashboardView(app, { tab: 'assistant' }),
  '/analytics': (app) => renderDashboardView(app, { tab: 'analytics' }),
  '/reports': (app) => renderDashboardView(app, { tab: 'reports' }),
  '/community': (app) => renderDashboardView(app, { tab: 'community' }),
  '/login': renderLoginView,
  '/register': renderRegisterView,
  '/modules': renderModulesView,
  '/capabilities': renderModulesView,
  '/about': renderAboutView,
};

export class Router {
  constructor(appElement) {
    this.app = appElement;
    this.currentRoute = null;
    this._dashState = null;
    this.protectedRoutes = [
      '/dashboard', '/children', '/profile', '/activities',
      '/behavior', '/assistant', '/ai', '/analytics', '/reports', '/community'
    ];
  }

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    window.addEventListener('auth:state-change', () => this.updateAuthNav());
    this.updateAuthNav();
    this.handleRoute();
  }

  handleRoute() {
    const rawHash = window.location.hash.slice(1) || '/';
    const [pathPart, queryPart] = rawHash.split('?');
    let hash = pathPart || '/';
    if (!hash.startsWith('/')) {
      hash = '/' + hash;
    }

    const childDetailMatch = hash.match(/^\/children\/(\d+)$/);
    const isChildDetail = Boolean(childDetailMatch);

    const activityDetailMatch = hash.match(/^\/activities\/(\d+)$/);
    const isActivityDetail = Boolean(activityDetailMatch);

    const isProtected =
      this.protectedRoutes.includes(hash) ||
      isChildDetail ||
      hash.startsWith('/children') ||
      isActivityDetail ||
      hash.startsWith('/activities');

    if (isProtected && !api.isAuthenticated()) {
      window.location.hash = `#/login?redirect=${encodeURIComponent(hash)}`;
      return;
    }

    if ((hash === '/login' || hash === '/register') && api.isAuthenticated()) {
      window.location.hash = '#/dashboard';
      return;
    }

    this.currentRoute = hash;
    document.body.classList.toggle('in-dashboard', isProtected);
    this.updateNavLinks(hash);
    this.updateAuthNav();

    const queryParams = new URLSearchParams(queryPart || '');
    const tabParam = queryParams.get('tab');
    const childIdParam = queryParams.get('child_id');
    const specificChildId = childIdParam ? parseInt(childIdParam, 10) : null;
    const openModal = queryParams.get('open_modal') === '1';

    if (isProtected) {
      let nextTab = tabParam || 'overview';
      let nextChildId = specificChildId;
      let nextActivityId = null;

      if (isChildDetail) {
        nextTab = 'child-details';
        nextChildId = parseInt(childDetailMatch[1], 10);
      } else if (isActivityDetail) {
        nextTab = 'activity-details';
        nextActivityId = parseInt(activityDetailMatch[1], 10);
      } else if (hash === '/children') nextTab = 'children';
      else if (hash === '/profile') nextTab = 'profile';
      else if (hash === '/activities') nextTab = 'activities';
      else if (hash === '/behavior') nextTab = 'behavior';
      else if (hash === '/assistant' || hash === '/ai') nextTab = 'assistant';
      else if (hash === '/analytics') nextTab = 'analytics';
      else if (hash === '/reports') nextTab = 'reports';
      else if (hash === '/community') nextTab = 'community';
      else if (hash === '/dashboard') nextTab = tabParam || 'overview';

      const curUserId = api.getUser()?.id;
      const curLang = i18n.getLanguage();
      if (
        this._dashState &&
        this._dashState.userId === curUserId &&
        this._dashState.lang === curLang &&
        this.app.querySelector('.dashboard-app-container')
      ) {
        this._dashState.renderTab(nextTab, nextChildId, nextActivityId, openModal);
        return;
      }

      this.app.innerHTML = '';
      renderDashboardView(this.app, {
        tab: nextTab,
        childId: nextChildId,
        activityId: nextActivityId,
        openModal,
        onReady: (renderTabFn) => {
          this._dashState = { userId: curUserId, lang: curLang, renderTab: renderTabFn };
        }
      });
      return;
    }

    this._dashState = null;
    const renderFunc = routes[hash] || renderNotFoundView;
    this.app.innerHTML = '';
    renderFunc(this.app);
  }

  updateNavLinks(currentHash) {
    const navMap = {
      'nav-home-link': 'nav.home',
      'nav-modules-link': 'nav.capabilities',
      'nav-about-link': 'nav.about',
    };

    for (const [id, key] of Object.entries(navMap)) {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = t(key);
      }
    }

    document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
      const href = (link.getAttribute('href') || '').replace('#', '').split('?')[0] || '/';
      const isMatch =
        (href === '/' && currentHash === '/') ||
        (href === '/modules' && (currentHash === '/modules' || currentHash === '/capabilities')) ||
        (href !== '/' && href === currentHash);

      if (isMatch) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  updateAuthNav() {
    const authContainer = document.getElementById('nav-auth-container');

    if (api.isAuthenticated()) {
      const user = api.getUser();
      const role = api.getRole() || 'PARENT';
      const roleKey = role === 'SPECIALIST' ? 'role.specialist' : (role === 'ADMINISTRATOR' ? 'role.administrator' : 'role.parent');

      if (authContainer) {
        authContainer.innerHTML = `
          <a href="#/dashboard" class="btn btn-primary btn-sm" id="btn-nav-dashboard">
            <span aria-hidden="true">🏠</span>
            <span>${escapeHtml(t('nav.dashboard'))}</span>
          </a>
          <div class="user-badge-chip">
            <span aria-hidden="true">👤</span>
            <span class="user-badge-name">${escapeHtml(user?.name || user?.email || t('common.user'))}</span>
            <span class="role-tag ${role.toLowerCase()}">${escapeHtml(t(roleKey))}</span>
          </div>
          <button class="btn btn-outline btn-sm" id="btn-logout" title="${escapeHtml(t('auth.sign_out'))}">
            ${escapeHtml(t('auth.sign_out'))}
          </button>
        `;

        const logoutBtn = authContainer.querySelector('#btn-logout');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', async () => {
            await api.logout();
            window.location.hash = '#/login';
          });
        }
      }
    } else {
      if (authContainer) {
        authContainer.innerHTML = `
          <a href="#/login" class="btn btn-outline btn-sm" id="btn-nav-login">${escapeHtml(t('nav.sign_in'))}</a>
          <a href="#/register" class="btn btn-primary btn-sm" id="btn-nav-register">${escapeHtml(t('nav.create_account'))}</a>
        `;
      }
    }
  }
}

/**
 * View 1: Home View
 */
export function renderHomeView(container) {
  const isLoggedIn = api.isAuthenticated();
  container.innerHTML = `
    <section class="hero-card">
      <div class="hero-tag">
        <span aria-hidden="true">🌟</span>
        <span>${escapeHtml(t('hero.badge'))}</span>
      </div>
      <h1 class="hero-title">${escapeHtml(t('hero.title'))}</h1>
      <p class="hero-description">${escapeHtml(t('hero.desc'))}</p>
      <div style="margin-top: var(--space-lg); display: flex; gap: var(--space-sm); flex-wrap: wrap;">
        ${isLoggedIn
          ? `<a href="#/dashboard" class="btn btn-primary">🏠 ${escapeHtml(t('nav.dashboard'))}</a>`
          : `<a href="#/register" class="btn btn-primary">${escapeHtml(t('hero.cta_parent'))}</a>`}
        <a href="#/modules" class="btn btn-outline">${escapeHtml(t('nav.capabilities'))}</a>
      </div>
    </section>

    <section id="project-info-section" class="card" style="margin-bottom: var(--space-xl);" aria-labelledby="project-info-heading">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); flex-wrap: wrap; margin-bottom: var(--space-md);">
        <div>
          <span class="badge badge-primary" style="margin-bottom: 8px;">💙 ${escapeHtml(t('home.info_badge'))}</span>
          <h2 id="project-info-heading" style="font-size: 1.38rem; margin-bottom: 0;">${escapeHtml(t('home.info_title'))}</h2>
        </div>
        <a href="#/about" class="btn btn-outline btn-sm">${escapeHtml(t('nav.about'))}</a>
      </div>

      <p style="font-size: 0.96rem; line-height: 1.75; margin-bottom: var(--space-lg);">
        ${escapeHtml(t('about.intro'))}
      </p>

      <div class="future-modules-grid">
        <article class="future-module-card">
          <h3><span aria-hidden="true">👨‍👩‍👧</span> ${escapeHtml(t('home.info_card1_title'))}</h3>
          <p>${escapeHtml(t('home.info_card1_desc'))}</p>
        </article>
        <article class="future-module-card">
          <h3><span aria-hidden="true">🩺</span> ${escapeHtml(t('home.info_card2_title'))}</h3>
          <p>${escapeHtml(t('home.info_card2_desc'))}</p>
        </article>
        <article class="future-module-card">
          <h3><span aria-hidden="true">🤖</span> ${escapeHtml(t('home.info_card3_title'))}</h3>
          <p>${escapeHtml(t('home.info_card3_desc'))}</p>
        </article>
        <article class="future-module-card">
          <h3><span aria-hidden="true">🔒</span> ${escapeHtml(t('home.info_card4_title'))}</h3>
          <p>${escapeHtml(t('home.info_card4_desc'))}</p>
        </article>
      </div>
    </section>

    <section aria-labelledby="highlights-heading">
      <div style="margin-bottom: var(--space-md);">
        <h2 id="highlights-heading" style="font-size: 1.45rem;">${escapeHtml(t('hero.features_title'))}</h2>
        <p>${escapeHtml(t('hero.features_subtitle'))}</p>
      </div>

      <div class="card-grid">
        <article class="card">
          <div class="card-header">
            <div class="card-icon blue" aria-hidden="true">👨‍👩‍👧</div>
            <span class="badge badge-success">${escapeHtml(t('common.active'))}</span>
          </div>
          <h3>${escapeHtml(t('hero.feat1_title'))}</h3>
          <p style="margin-bottom: 0;">${escapeHtml(t('hero.feat1_desc'))}</p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon teal" aria-hidden="true">🧩</div>
            <span class="badge badge-primary">${escapeHtml(t('common.active'))}</span>
          </div>
          <h3>${escapeHtml(t('hero.feat2_title'))}</h3>
          <p style="margin-bottom: 0;">${escapeHtml(t('hero.feat2_desc'))}</p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon purple" aria-hidden="true">🤖</div>
            <span class="badge badge-success">${escapeHtml(t('common.active'))}</span>
          </div>
          <h3>${escapeHtml(t('hero.feat3_title'))}</h3>
          <p style="margin-bottom: 0;">${escapeHtml(t('hero.feat3_desc'))}</p>
        </article>
      </div>
    </section>
  `;
}

/**
 * View 2: Login
 */
export function renderLoginView(container) {
  container.innerHTML = `
    <div class="split-login-wrapper">
      <div class="split-login-banner">
        <div style="display: inline-flex; align-items: center; gap: 8px; background: #ffffff; padding: 6px 14px; border-radius: 9999px; font-size: 0.85rem; font-weight: 700; color: var(--color-primary); border: 1px solid #c7d2fe;">
          <span aria-hidden="true">💙</span>
          <span>${escapeHtml(t('app.name'))}</span>
        </div>

        <h2 style="font-size: clamp(1.5rem, 2.5vw, 2.1rem); font-weight: 800; color: #1e1b4b; margin-top: 1rem; margin-bottom: 0.5rem;">
          ${escapeHtml(t('app.tagline'))}
        </h2>
        <p style="font-size: 0.98rem; color: #4338ca; max-width: 440px; margin-bottom: 1.5rem; line-height: 1.65;">
          ${escapeHtml(t('hero.desc'))}
        </p>

        <img
          src="img/login_hero.png"
          alt="${escapeHtml(t('app.name'))}"
          class="split-login-hero-img"
          onerror="this.style.display='none'"
        >
      </div>

      <div class="split-login-form-side">
        <div class="split-login-form-box">
          <div style="margin-bottom: 1.5rem;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.4rem;">
              <span style="font-size: 1.85rem;" aria-hidden="true">🧩</span>
              <h1 style="font-size: 1.65rem; font-weight: 800; margin-bottom: 0;">${escapeHtml(t('auth.welcome_back'))}</h1>
            </div>
            <p style="font-size: 0.92rem; color: #64748b; margin-bottom: 0;">${escapeHtml(t('auth.welcome_subtitle'))}</p>
          </div>

          <div id="login-alert-container"></div>

          <form id="login-form" novalidate>
            <div class="form-group">
              <label for="login-email" class="form-label">${escapeHtml(t('auth.email'))} <span class="required">*</span></label>
              <input
                type="email"
                id="login-email"
                name="email"
                class="form-input"
                placeholder="name@example.com"
                required
                autocomplete="email"
              >
            </div>

            <div class="form-group">
              <label for="login-password" class="form-label">${escapeHtml(t('auth.password'))} <span class="required">*</span></label>
              <input
                type="password"
                id="login-password"
                name="password"
                class="form-input"
                placeholder="••••••••"
                required
                autocomplete="current-password"
              >
            </div>

            <div class="form-group">
              <label for="login-role" class="form-label">${escapeHtml(t('auth.role_select'))}</label>
              <select id="login-role" class="form-select">
                <option value="PARENT">${escapeHtml(t('auth.role_parent'))}</option>
                <option value="SPECIALIST">${escapeHtml(t('auth.role_specialist'))}</option>
                <option value="ADMINISTRATOR">${escapeHtml(t('auth.role_admin'))}</option>
              </select>
            </div>

            <div style="margin-bottom: 1.25rem; margin-top: 1rem;">
              <button type="submit" id="btn-login-submit" class="btn btn-primary btn-block">
                ${escapeHtml(t('auth.btn_login'))}
              </button>
            </div>
          </form>

          <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 12px 14px; margin-bottom: 1.25rem;">
            <div style="font-size: 0.78rem; font-weight: 700; color: #475569; margin-bottom: 8px;">
              ${escapeHtml(t('auth.demo_credentials_title'))}
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-parent">${escapeHtml(t('auth.demo_father'))}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-specialist">${escapeHtml(t('auth.demo_specialist'))}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-admin">${escapeHtml(t('auth.demo_admin'))}</button>
            </div>
          </div>

          <div class="auth-footer">
            ${escapeHtml(t('auth.no_account'))} <a href="#/register">${escapeHtml(t('auth.create_one'))}</a>
          </div>
        </div>
      </div>
    </div>
  `;

  const emailInput = container.querySelector('#login-email');
  const passInput = container.querySelector('#login-password');
  const roleSelect = container.querySelector('#login-role');

  container.querySelector('#btn-fill-parent')?.addEventListener('click', () => {
    emailInput.value = 'ahmed.father@example.com';
    passInput.value = 'ParentPassword123!';
    roleSelect.value = 'PARENT';
  });
  container.querySelector('#btn-fill-specialist')?.addEventListener('click', () => {
    emailInput.value = 'dr.khalid@example.com';
    passInput.value = 'SpecialistPassword123!';
    roleSelect.value = 'SPECIALIST';
  });
  container.querySelector('#btn-fill-admin')?.addEventListener('click', () => {
    emailInput.value = 'admin@socialassistant.org';
    passInput.value = 'AdminPassword123!';
    roleSelect.value = 'ADMINISTRATOR';
  });

  const form = container.querySelector('#login-form');
  const alertContainer = container.querySelector('#login-alert-container');
  const submitBtn = container.querySelector('#btn-login-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const email = emailInput.value.trim();
    const password = passInput.value;

    if (!email || !password) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger">
          ${i18n.isRTL() ? 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' : 'Please provide both email address and password.'}
        </div>
      `;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t('auth.signing_in');

    try {
      const response = await api.login(email, password);
      if (response.success) {
        showToast(t('common.success'), 'success');
        setTimeout(() => {
          window.location.hash = '#/dashboard';
        }, 350);
      }
    } catch (err) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger">
          ${escapeHtml(err.message || (i18n.isRTL() ? 'بيانات الاعتماد غير صحيحة.' : 'Invalid email or password.'))}
        </div>
      `;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('auth.btn_login');
    }
  });
}

/**
 * View 3: User Registration
 */
export function renderRegisterView(container) {
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-icon" aria-hidden="true">📝</div>
          <h1 class="auth-title">${escapeHtml(t('auth.register_title'))}</h1>
          <p class="auth-subtitle">${escapeHtml(t('auth.register_subtitle'))}</p>
        </div>

        <div id="register-alert-container"></div>

        <form id="register-form" novalidate>
          <div class="form-group">
            <label for="reg-name" class="form-label">${escapeHtml(t('auth.full_name'))} <span class="required">*</span></label>
            <input
              type="text"
              id="reg-name"
              name="name"
              class="form-input"
              placeholder="${i18n.isRTL() ? 'مثال: سارة المنصور' : 'e.g. Sarah Al-Mansoor'}"
              required
            >
          </div>

          <div class="form-group">
            <label for="reg-email" class="form-label">${escapeHtml(t('auth.email'))} <span class="required">*</span></label>
            <input
              type="email"
              id="reg-email"
              name="email"
              class="form-input"
              placeholder="name@example.com"
              required
              autocomplete="email"
            >
          </div>

          <div class="form-group">
            <label for="reg-password" class="form-label">${escapeHtml(t('auth.password'))} <span class="required">*</span></label>
            <input
              type="password"
              id="reg-password"
              name="password"
              class="form-input"
              placeholder="••••••••"
              required
              autocomplete="new-password"
            >
            <div class="form-hint">${escapeHtml(t('auth.password_hint'))}</div>
          </div>

          <div class="form-group">
            <label for="reg-role" class="form-label">${escapeHtml(t('auth.role_select'))} <span class="required">*</span></label>
            <select id="reg-role" name="role" class="form-select" required>
              <option value="PARENT">${escapeHtml(t('auth.role_parent'))}</option>
              <option value="SPECIALIST">${escapeHtml(t('auth.role_specialist'))}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="reg-phone" class="form-label">${escapeHtml(t('auth.phone'))}</label>
            <input
              type="tel"
              id="reg-phone"
              name="phone_number"
              class="form-input"
              placeholder="+966 50 123 4567"
            >
          </div>

          <div style="margin-bottom: var(--space-md); margin-top: var(--space-lg);">
            <button type="submit" id="btn-register-submit" class="btn btn-primary btn-block">
              ${escapeHtml(t('auth.btn_register'))}
            </button>
          </div>
        </form>

        <div class="auth-footer">
          ${escapeHtml(t('auth.have_account'))} <a href="#/login">${escapeHtml(t('auth.sign_in_here'))}</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#register-form');
  const alertContainer = container.querySelector('#register-alert-container');
  const submitBtn = container.querySelector('#btn-register-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const name = container.querySelector('#reg-name').value.trim();
    const email = container.querySelector('#reg-email').value.trim();
    const password = container.querySelector('#reg-password').value;
    const role = container.querySelector('#reg-role').value;
    const phoneNumber = container.querySelector('#reg-phone').value.trim();

    if (!name || !email || !password) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger">
          ${i18n.isRTL() ? 'يرجى تعبئة الحقول المطلوبة (الاسم، البريد الإلكتروني، كلمة المرور).' : 'Please fill in all required fields (Name, Email, Password).'}
        </div>
      `;
      return;
    }

    if (password.length < 8) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger">
          ${i18n.isRTL() ? 'يجب أن تتكون كلمة المرور من 8 خانات على الأقل.' : 'Password must be at least 8 characters long.'}
        </div>
      `;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t('auth.registering');

    try {
      const response = await api.register({
        name,
        email,
        password,
        role,
        phone_number: phoneNumber || undefined,
      });

      if (response.success) {
        showToast(t('common.success'), 'success');
        setTimeout(() => {
          window.location.hash = '#/dashboard';
        }, 400);
      }
    } catch (err) {
      let errorMsg = escapeHtml(err.message || (i18n.isRTL() ? 'فشل إنشاء الحساب.' : 'Registration failed.'));
      if (err.details && typeof err.details === 'object') {
        const detailsList = Object.entries(err.details)
          .map(([field, msgs]) => `<li><strong>${escapeHtml(field)}:</strong> ${escapeHtml(Array.isArray(msgs) ? msgs.join(', ') : msgs)}</li>`)
          .join('');
        errorMsg = `<ul style="margin: 0; padding-inline-start: 1.25rem;">${detailsList}</ul>`;
      }

      alertContainer.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('auth.btn_register');
    }
  });
}

/**
 * View 4: Authenticated Dashboard Shell (Parent & Specialist)
 */
export async function renderDashboardView(container, { tab = 'overview', childId = null, activityId = null, openModal = false, onReady = null } = {}) {
  let user = api.getUser();
  const role = api.getRole() || 'PARENT';
  const isSpecialist = role === 'SPECIALIST';
  const roleKey = isSpecialist ? 'role.specialist' : (role === 'ADMINISTRATOR' ? 'role.administrator' : 'role.parent');

  let childrenList = [];
  let currentTab = tab;
  let activeChildId = childId;
  let activeActivityId = activityId;
  let isOpenModal = openModal;

  const firstName = user?.name ? user.name.split(' ')[0] : (isSpecialist ? t('auth.role_specialist').split('/')[0].trim() : t('common.account'));

  container.innerHTML = `
    <div class="dashboard-app-container">
      <aside class="dashboard-sidebar" role="navigation" aria-label="Dashboard Sidebar">
        <div class="sidebar-brand-box">
          <div class="sidebar-brand-icon" aria-hidden="true">💙</div>
          <div>
            <div class="sidebar-brand-title">${escapeHtml(t('app.name'))}</div>
            <div style="font-size: 0.72rem; color: #64748b; font-weight: 600;">${escapeHtml(t('dashboard.asd_care'))}</div>
          </div>
        </div>

        <ul class="sidebar-nav-list">
          <li>
            <button class="sidebar-nav-item ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">
              <span class="nav-icon" aria-hidden="true">${isSpecialist ? '🩺' : '🏠'}</span>
              <span>${escapeHtml(isSpecialist ? t('specialist.caseload_cockpit') : t('nav.dashboard'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'children' || currentTab === 'child-details' ? 'active' : ''}" data-tab="children">
              <span class="nav-icon" aria-hidden="true">👶</span>
              <span style="flex: 1;">${escapeHtml(isSpecialist ? t('specialist.caseload_students') : t('nav.children'))}</span>
              <span id="sidebar-child-count" class="badge badge-primary" style="font-size: 0.7rem; padding: 2px 7px; display: none;">0</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'activities' || currentTab === 'activity-details' ? 'active' : ''}" data-tab="activities">
              <span class="nav-icon" aria-hidden="true">🧩</span>
              <span>${escapeHtml(t('nav.activities'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'behavior' ? 'active' : ''}" data-tab="behavior">
              <span class="nav-icon" aria-hidden="true">📊</span>
              <span style="flex: 1;">${escapeHtml(t('nav.behavior'))}</span>
              <span class="badge-new">${escapeHtml(t('behavior.new_badge'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'assistant' ? 'active' : ''}" data-tab="assistant">
              <span class="nav-icon" aria-hidden="true">🤖</span>
              <span>${escapeHtml(t('nav.assistant'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'analytics' ? 'active' : ''}" data-tab="analytics">
              <span class="nav-icon" aria-hidden="true">📈</span>
              <span>${escapeHtml(t('nav.analytics'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'reports' ? 'active' : ''}" data-tab="reports">
              <span class="nav-icon" aria-hidden="true">📑</span>
              <span>${escapeHtml(t('nav.reports'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'community' ? 'active' : ''}" data-tab="community">
              <span class="nav-icon" aria-hidden="true">👥</span>
              <span>${escapeHtml(t('nav.community'))}</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'profile' ? 'active' : ''}" data-tab="profile">
              <span class="nav-icon" aria-hidden="true">👤</span>
              <span>${escapeHtml(t('nav.profile'))}</span>
            </button>
          </li>
        </ul>

        <div class="sidebar-user-footer" style="border-top: 1px solid #f1f5f9; padding-top: 1rem; margin-top: 1rem;">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.75rem; padding: 0 4px;">
            <div class="dash-avatar-small">
              ${escapeHtml(user?.name ? user.name[0].toUpperCase() : '👤')}
            </div>
            <div style="overflow: hidden; min-width: 0;">
              <div style="font-size: 0.85rem; font-weight: 700; color: #1e293b; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;">
                ${escapeHtml(user?.name || user?.email || t('common.user'))}
              </div>
              <span class="role-tag ${role.toLowerCase()}" style="font-size: 0.65rem; padding: 1px 6px;">
                ${escapeHtml(t(roleKey))}
              </span>
            </div>
          </div>
          <button class="sidebar-logout-btn" id="btn-sidebar-logout">
            <span aria-hidden="true">🚪</span>
            <span>${escapeHtml(t('auth.sign_out'))}</span>
          </button>
        </div>
      </aside>

      <section class="dashboard-main-area">
        <div class="dash-topbar">
          <div>
            <h1 class="dash-greeting-title">
              ${escapeHtml(isSpecialist ? t('dashboard.greeting_specialist', { name: firstName }) : t('dashboard.greeting_parent', { name: firstName }))}
            </h1>
            <p class="dash-greeting-subtitle">
              ${escapeHtml(isSpecialist ? t('dashboard.subtitle_specialist') : t('dashboard.subtitle_parent'))}
            </p>
          </div>

          <div class="dash-header-right">
            <button id="btn-quick-new-behavior" class="btn btn-outline btn-sm" type="button">
              <span aria-hidden="true">📝</span>
              <span>+ ${escapeHtml(t('behavior.log_button'))}</span>
              <span class="badge-new">${escapeHtml(t('behavior.new_badge'))}</span>
            </button>

            ${isSpecialist ? `
              <button id="btn-quick-specialist-refresh" class="btn btn-primary btn-sm" type="button">
                <span aria-hidden="true">🔄</span>
                <span>${escapeHtml(t('specialist.refresh_caseload'))}</span>
              </button>
            ` : `
              <button id="btn-quick-add-child" class="btn btn-primary btn-sm" type="button">
                <span aria-hidden="true">+</span>
                <span>${escapeHtml(t('dashboard.add_child'))}</span>
              </button>
            `}

            <div class="dash-user-pill">
              <div class="dash-avatar-small">${escapeHtml(user?.name ? user.name[0].toUpperCase() : '👤')}</div>
              <span style="font-size: 0.88rem;">${escapeHtml(firstName)}</span>
            </div>
          </div>
        </div>

        <div id="dashboard-tab-content">
          <div class="loading-placeholder">
            <div class="spinner" aria-hidden="true"></div>
            <p>${escapeHtml(t('common.loading'))}</p>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#btn-sidebar-logout')?.addEventListener('click', async () => {
    await api.logout();
    window.location.hash = '#/login';
  });

  container.querySelector('#btn-quick-specialist-refresh')?.addEventListener('click', () => {
    renderTabContent('overview');
  });

  container.querySelector('#btn-quick-new-behavior')?.addEventListener('click', () => {
    if (childrenList.length === 0) {
      showToast(t('dashboard.no_children_desc'), 'info');
      window.location.hash = '#/children';
      return;
    }
    openBehaviorLogModal({
      child: childrenList[0],
      onSaved: () => {
        showToast(t('behavior.saved_success'), 'success');
        if (currentTab === 'behavior' || currentTab === 'child-details' || currentTab === 'overview') {
          renderTabContent(currentTab, activeChildId, activeActivityId);
        }
      }
    });
  });

  container.querySelector('#btn-quick-add-child')?.addEventListener('click', () => {
    openChildModal({
      onSaved: async (savedChild) => {
        await refreshChildren();
        showToast(t('common.success'), 'success');
        if (currentTab === 'children') {
          renderTabContent('children');
        } else {
          window.location.hash = `#/children/${savedChild.id}`;
        }
      }
    });
  });

  container.querySelectorAll('.sidebar-nav-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetTab = item.getAttribute('data-tab');
      const routeMap = {
        overview: '#/dashboard',
        children: '#/children',
        activities: '#/activities',
        profile: '#/profile',
        behavior: '#/behavior',
        assistant: '#/assistant',
        analytics: '#/analytics',
        reports: '#/reports',
        community: '#/community',
      };
      if (routeMap[targetTab]) {
        window.location.hash = routeMap[targetTab];
      }
    });
  });

  await refreshChildren();
  renderTabContent(currentTab, activeChildId, activeActivityId, isOpenModal);
  if (typeof onReady === 'function') {
    onReady((nextTab, nextChildId, nextActivityId, nextOpenModal) => {
      activeChildId = nextChildId;
      activeActivityId = nextActivityId;
      isOpenModal = Boolean(nextOpenModal);
      renderTabContent(nextTab, nextChildId, nextActivityId, isOpenModal);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  async function refreshChildren() {
    try {
      const res = await api.getChildren();
      if (res.success && Array.isArray(res.data)) {
        childrenList = res.data;
        const countBadge = container.querySelector('#sidebar-child-count');
        if (countBadge) {
          countBadge.textContent = childrenList.length;
          countBadge.style.display = 'inline-flex';
        }
      }
    } catch (err) {
      console.error('Failed to load children list', err);
    }
  }

  function renderTabContent(tabName, specificChildId = null, specificActivityId = null, openModalFlag = isOpenModal) {
    currentTab = tabName;
    const contentArea = container.querySelector('#dashboard-tab-content');
    if (!contentArea) return;

    container.querySelectorAll('.sidebar-nav-item').forEach((item) => {
      const tName = item.getAttribute('data-tab');
      const isActive =
        tName === tabName ||
        (tabName === 'child-details' && tName === 'children') ||
        (tabName === 'activity-details' && tName === 'activities');
      item.classList.toggle('active', isActive);
    });

    if (tabName === 'overview') renderOverviewTab(contentArea);
    else if (tabName === 'children') renderChildrenTab(contentArea);
    else if (tabName === 'child-details') renderChildDetailsTab(contentArea, specificChildId);
    else if (tabName === 'profile') renderProfileTab(contentArea);
    else if (tabName === 'activities') renderActivitiesTab(contentArea);
    else if (tabName === 'activity-details') renderActivityDetailsTab(contentArea, specificActivityId || activeActivityId);
    else if (tabName === 'behavior') renderBehaviorComponent(contentArea, { selectedChildId: specificChildId || activeChildId });
    else if (tabName === 'assistant') renderAIAssistantComponent(contentArea, { selectedChildId: specificChildId || activeChildId });
    else if (tabName === 'analytics') renderAnalyticsComponent(contentArea, { selectedChildId: specificChildId || activeChildId });
    else if (tabName === 'reports') renderReportsComponent(contentArea, { selectedChildId: specificChildId || activeChildId, openModal: openModalFlag });
    else if (tabName === 'community') renderCommunityComponent(contentArea);
  }

  function renderOverviewTab(mount) {
    if (isSpecialist) {
      renderSpecialistDashboardComponent(mount);
      return;
    }

    const firstChild = childrenList[0];
    const childName = firstChild ? firstChild.name : (i18n.isRTL() ? 'طفلك' : 'Your Child');

    mount.innerHTML = `
      <div class="dash-content-grid">
        <div>
          <div class="recommendation-card" style="margin-bottom: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 8px;">
              <span class="badge badge-warning">⭐ ${escapeHtml(t('dashboard.daily_spotlight'))}</span>
              <span style="font-size: 0.85rem; color: #64748b;">${escapeHtml(t('dashboard.spotlight_time'))}</span>
            </div>

            <img
              src="img/dashboard_preview.png"
              alt="${escapeHtml(t('dashboard.spotlight_title'))}"
              class="recommendation-banner-img"
              onerror="this.style.display='none'"
            >

            <h2 class="recommendation-title">${escapeHtml(t('dashboard.spotlight_title'))}</h2>
            <p class="recommendation-desc">${escapeHtml(t('dashboard.spotlight_desc', { name: childName }))}</p>

            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
              <a href="#/activities" class="btn btn-primary">${escapeHtml(t('dashboard.browse_library'))}</a>
              <button class="btn btn-outline" id="btn-goto-children-from-banner" type="button">
                ${escapeHtml(t('dashboard.view_profile_btn', { name: childName }))}
              </button>
            </div>
          </div>

          <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 8px;">
              <div>
                <h3 style="font-size: 1.15rem; margin-bottom: 2px;">${escapeHtml(t('dashboard.registered_children'))}</h3>
                <p style="font-size: 0.85rem; margin-bottom: 0;">${escapeHtml(t('dashboard.manage_children_sub'))}</p>
              </div>
              <button id="btn-overview-add-child" class="btn btn-outline btn-sm" type="button">
                + ${escapeHtml(t('dashboard.add_child'))}
              </button>
            </div>

            ${childrenList.length === 0 ? `
              <div style="text-align: center; padding: 2rem 1rem; background-color: #f8fafc; border-radius: 12px; border: 1px dashed #cbd5e1;">
                <div style="font-size: 2rem; margin-bottom: 6px;" aria-hidden="true">👶</div>
                <div style="font-weight: 700; color: #334155; margin-bottom: 4px;">${escapeHtml(t('dashboard.no_children_title'))}</div>
                <p style="font-size: 0.85rem; margin-bottom: 12px;">${escapeHtml(t('dashboard.no_children_desc'))}</p>
                <button id="btn-first-child-cta" class="btn btn-primary btn-sm" type="button">${escapeHtml(t('dashboard.register_child_btn'))}</button>
              </div>
            ` : `
              <div style="display: flex; flex-direction: column; gap: 10px;">
                ${childrenList.map((c) => `
                  <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 12px 14px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
                      <div class="child-avatar-badge" style="width: 42px; height: 42px; font-size: 1.15rem;">
                        ${escapeHtml(c.name ? c.name[0].toUpperCase() : '👶')}
                      </div>
                      <div style="min-width: 0;">
                        <div style="font-weight: 700; color: #0f172a; font-size: 0.95rem;">${escapeHtml(c.name)}</div>
                        <div style="font-size: 0.8rem; color: #64748b;">
                          ${escapeHtml(c.relationship_display || c.relationship || '')} • ${escapeHtml(c.diagnosis_display || c.diagnosis_info || '')}
                        </div>
                      </div>
                    </div>
                    <a href="#/children/${c.id}" class="btn btn-outline btn-sm">${escapeHtml(t('common.details'))} →</a>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>

        <div>
          <div class="stat-widget-card">
            <div class="stat-widget-icon" style="background-color: var(--color-secondary);" aria-hidden="true">✓</div>
            <div class="stat-widget-content">
              <div class="stat-widget-title">${escapeHtml(t('dashboard.stat_activities_completed'))}</div>
              <div class="stat-widget-number tabular-nums" id="overview-activities-completed-count">0</div>
              <div class="stat-widget-sub">${escapeHtml(t('dashboard.stat_activities_sub'))}</div>
            </div>
          </div>

          <div class="stat-widget-card">
            <div class="stat-widget-icon" style="background-color: var(--color-primary);" aria-hidden="true">👶</div>
            <div class="stat-widget-content">
              <div class="stat-widget-title">${escapeHtml(t('dashboard.stat_registered_children'))}</div>
              <div class="stat-widget-number tabular-nums">${childrenList.length}</div>
              <div class="stat-widget-sub">${escapeHtml(t('dashboard.stat_children_sub'))}</div>
            </div>
          </div>

          <div class="progress-widget-card">
            <div class="progress-widget-header">
              <div class="progress-widget-title">${escapeHtml(t('dashboard.skill_balance'))}</div>
              <span class="badge badge-primary">${escapeHtml(t('dashboard.skill_active_engine'))}</span>
            </div>

            <div id="overview-skill-balance-body">
              <div class="loading-placeholder" style="padding: 1.25rem;">
                <div class="spinner-sm" aria-hidden="true"></div>
              </div>
            </div>

            <div style="margin-top: 1.25rem; padding-top: 0.9rem; border-top: 1px solid #f1f5f9; font-size: 0.8rem; color: #64748b;">
              💡 ${escapeHtml(t('dashboard.engine_active'))}
            </div>
          </div>
        </div>
      </div>
    `;

    mount.querySelector('#btn-goto-children-from-banner')?.addEventListener('click', () => {
      window.location.hash = firstChild ? `#/children/${firstChild.id}` : '#/children';
    });

    mount.querySelectorAll('#btn-overview-add-child, #btn-first-child-cta').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChildModal({
          onSaved: async () => {
            await refreshChildren();
            renderTabContent('overview');
          }
        });
      });
    });

    // Load real activity completion count
    api.getActivityLogs({ completed: true }).then((res) => {
      if (res.success && Array.isArray(res.data)) {
        const countEl = mount.querySelector('#overview-activities-completed-count');
        if (countEl) countEl.textContent = res.data.length;
      }
    }).catch(() => {});

    // Load real category skill balance from backend analytics
    const skillMount = mount.querySelector('#overview-skill-balance-body');
    if (firstChild && skillMount) {
      api.getChildAnalytics(firstChild.id, 30).then((res) => {
        const cats = res?.data?.activities_summary?.by_category || [];
        if (!cats.length) {
          skillMount.innerHTML = `<p style="font-size: 0.88rem; color: #64748b; margin-bottom: 0; text-align: center; padding: 1rem 0;">${escapeHtml(t('dashboard.skill_empty'))}</p>`;
          return;
        }
        const styleMap = {
          COMMUNICATION: { cls: 'pink', icon: '🗣️', color: '#ec4899' },
          SENSORY: { cls: 'orange', icon: '🎨', color: '#f97316' },
          MOTOR: { cls: 'yellow', icon: '🧩', color: '#eab308' },
          DAILY_LIVING: { cls: 'teal', icon: '🌿', color: '#14b8a6' },
          SOCIAL: { cls: 'indigo', icon: '🤝', color: '#4f46e5' },
          COGNITIVE: { cls: 'indigo', icon: '🧠', color: '#6366f1' }
        };
        skillMount.innerHTML = cats.slice(0, 4).map((cat) => {
          const st = styleMap[cat.code] || { cls: 'indigo', icon: '🎯', color: '#4f46e5' };
          return `
            <div class="progress-row-item">
              <div class="progress-row-icon ${st.cls}" aria-hidden="true">${st.icon}</div>
              <div class="progress-row-body">
                <div class="progress-label-wrap">
                  <span>${escapeHtml(cat.name)}</span>
                  <span class="tabular-nums">${cat.completion_rate}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: ${Math.min(cat.completion_rate, 100)}%; background-color: ${st.color};"></div>
                </div>
              </div>
            </div>
          `;
        }).join('');
      }).catch(() => {
        skillMount.innerHTML = `<p style="font-size: 0.88rem; color: #64748b; margin-bottom: 0; text-align: center;">${escapeHtml(t('dashboard.skill_empty'))}</p>`;
      });
    } else if (skillMount) {
      skillMount.innerHTML = `<p style="font-size: 0.88rem; color: #64748b; margin-bottom: 0; text-align: center; padding: 1rem 0;">${escapeHtml(t('dashboard.skill_empty'))}</p>`;
    }
  }

  function renderChildrenTab(mount) {
    renderChildListComponent(mount, {
      children: childrenList,
      onAddChild: () => {
        openChildModal({
          onSaved: async () => {
            await refreshChildren();
            renderChildrenTab(mount);
          }
        });
      },
      onViewChild: (cId) => {
        window.location.hash = `#/children/${cId}`;
      },
      onEditChild: (child) => {
        openChildModal({
          child,
          onSaved: async () => {
            await refreshChildren();
            renderChildrenTab(mount);
          }
        });
      },
      onDeleteChild: async (cId) => {
        try {
          await api.deleteChild(cId);
          await refreshChildren();
          showToast(t('common.success'), 'success');
          renderChildrenTab(mount);
        } catch (err) {
          showToast(err.message || t('common.error'), 'error');
        }
      }
    });
  }

  function renderChildDetailsTab(mount, cId) {
    renderChildDetailsComponent(mount, cId, {
      onBack: () => {
        window.location.hash = '#/children';
      },
      onEdit: (child, onUpdateComplete) => {
        openChildModal({
          child,
          onSaved: async (updatedChild) => {
            await refreshChildren();
            if (onUpdateComplete) onUpdateComplete(updatedChild);
          }
        });
      },
      onDelete: (child) => {
        if (confirm(t('child.delete_confirm', { name: child.name }))) {
          api.deleteChild(child.id)
            .then(async () => {
              await refreshChildren();
              showToast(t('common.success'), 'success');
              window.location.hash = '#/children';
            })
            .catch((err) => {
              showToast(err.message || t('common.error'), 'error');
            });
        }
      }
    });
  }

  async function renderProfileTab(mount) {
    mount.innerHTML = `
      <div class="loading-placeholder">
        <div class="spinner" aria-hidden="true"></div>
        <p>${escapeHtml(t('common.loading'))}</p>
      </div>
    `;
    try {
      const res = await api.getProfile();
      if (res.success && res.data) {
        user = res.data.user || res.data;
      }
    } catch (e) {
      console.warn('Using cached session profile', e);
    }

    renderProfileComponent(mount, {
      user,
      onProfileUpdated: (updatedUser) => {
        user = updatedUser;
        const greeting = container.querySelector('.dash-greeting-title');
        if (greeting && user.name) {
          const fName = user.name.split(' ')[0];
          greeting.textContent = isSpecialist
            ? t('dashboard.greeting_specialist', { name: fName })
            : t('dashboard.greeting_parent', { name: fName });
        }
      }
    });
  }

  function renderActivitiesTab(mount) {
    renderActivityListComponent(mount, {
      onSelectActivity: (actId) => {
        window.location.hash = `#/activities/${actId}`;
      }
    });
  }

  function renderActivityDetailsTab(mount, actId) {
    renderActivityDetailsComponent(mount, actId, {
      onBack: () => {
        window.location.hash = '#/activities';
      }
    });
  }
}

/**
 * View 5: Platform Capabilities
 */
export function renderModulesView(container) {
  const isAr = i18n.isRTL();
  const modules = [
    { num: 1, name: isAr ? 'تهيئة المشروع والبنية المعمارية' : 'Project Initialization & Architecture', desc: isAr ? 'فصل البنية بين الواجهة والخلفية وتكامل فحص الاتصال الحي.' : 'Frontend/backend separation, modular components, and API health verification.' },
    { num: 2, name: isAr ? 'تصميم قاعدة البيانات والعلاقات المعيارية 3NF' : 'Database Design & Relational Schema', desc: isAr ? 'نماذج علائقية مطبعة للمستخدمين، الأطفال، الأنشطة، وسجلات الملاحظات.' : 'Normalized 3NF relational models for users, children, activities, and logs.' },
    { num: 3, name: isAr ? 'بنية الواجهات البرمجية وطبقة الخدمات' : 'Backend Architecture & API Endpoints', desc: isAr ? 'طبقات خدمات مفصولة، تسلسل البيانات، ومغلفات استجابة موحدة.' : 'Service abstractions, serializers, REST endpoints, and consistent envelopes.' },
    { num: 4, name: isAr ? 'التوثيق الرقمي والتحكم بالصلاحيات (RBAC)' : 'Authentication & Role-Based Access', desc: isAr ? 'تشفير كلمات المرور، رموز JWT، وحماية الصلاحيات بحسب الأدوار.' : 'Cryptographic password hashing, JWT stateless tokens, and role-based permissions.' },
    { num: 5, name: isAr ? 'إدارة ملفات الأطفال وأولياء الأمور' : 'Parent & Child Profile Management', desc: isAr ? 'إدارة الملفات الشخصية، الحساسيات الحسية، ومستويات الدعم النمائي.' : 'Profile viewing/editing, child CRUD, ownership authorization, and sensory profile.' },
    { num: 6, name: isAr ? 'بنك الأنشطة التنموية المقنن' : 'Curated Activity Library', desc: isAr ? 'تمارين تفاعلية مصنفة حسب المجالات، تصفية الصعوبة، والبحث الذكي.' : 'Categorized exercises, multi-field search, difficulty filtering, and sensory guides.' },
    { num: 7, name: isAr ? 'إسناد الأنشطة وتوثيق الإنجازات' : 'Activity Assignment & Milestone Logs', desc: isAr ? 'إسناد الأنشطة، توثيق الإنجاز، التقييم من 0-100، وسجل التطور.' : 'Authorized activity assignment, completion recording, scoring, and progress history.' },
    { num: 8, name: isAr ? 'متابعة الملاحظات السلوكية والمحفزات' : 'Behavior Tracking & Sensory Triggers', desc: isAr ? 'توثيق المواقف، المحفزات البيئية، شدة السلوك، واستراتيجيات التهدئة.' : 'Behavioral incident logging, intensity scales, date filtering, and calming notes.' },
    { num: 9, name: isAr ? 'المساعد الاستشاري التكيفي بالذكاء الاصطناعي' : 'Adaptive AI Guidance Assistant', desc: isAr ? 'استشارات تربوية وسلوكية موجهة مع ضوابط أمان وتنويهات طبية صارمة.' : 'Empathetic conversational parenting strategies with clinically safe guardrails.' },
    { num: 10, name: isAr ? 'أمان الذكاء الاصطناعي ومواءمة السياق' : 'AI Safety Guardrails & Context Safety', desc: isAr ? 'توجيه آمن عبر النماذج المتاحة، تعقيم البيانات الحساسة، وتخصيص الردود.' : 'Dynamic provider routing, context sanitization, and non-clinical safety boundaries.' },
    { num: 11, name: isAr ? 'محرك التحليلات الإحصائية والمؤشرات النمائية' : 'Progress Analytics & Statistical Engine', desc: isAr ? 'معالجة البيانات وحساب نسب الإتقان حسب المجالات ومسارات التطور.' : 'Data processing for domain mastery, rolling averages, and trend calculations.' },
    { num: 12, name: isAr ? 'توليد التقارير السردية الشاملة' : 'Automated Progress Report Generation', desc: isAr ? 'تقارير دورية شاملة تجمع المؤشرات السلوكية والأنشطة قابلة للطباعة PDF.' : 'Comprehensive narrative progress reports with behavioral trends and printable PDF view.' },
    { num: 13, name: isAr ? 'لوحة قيادة المختصين وإدارة الحالات' : 'Teacher & Specialist Caseload Cockpit', desc: isAr ? 'متابعة الطلاب المصرح بهم، شريط التنبيهات السلوكية، وإدارة أذونات الربط.' : 'Dedicated specialist cockpit, caseload roster, link authorizations, and alert feeds.' },
    { num: 14, name: isAr ? 'منتدى مجتمع الدعم ومشاركات المختصين' : 'Community Forum & Peer Support', desc: isAr ? 'تبادل الخبرات الأسرية، ردود متسلسلة، ومشاركات موثقة من أخصائيين معتمدين.' : 'Supportive discussions, threaded replies, verified specialist insights, and search.' },
    { num: 15, name: isAr ? 'أمان النظام وتفويض متعدد الأطراف' : 'System Security & Multi-Tenant Authorization', desc: isAr ? 'عزل بيانات المستخدمين، حماية الروابط المتبادلة، واختبارات شاملة للنظام.' : 'Strict multi-tenant boundaries, mutual authorization verification, and end-to-end testing.' },
    { num: 16, name: isAr ? 'تجربة مستخدم هادئة حسياً وثنائية اللغة' : 'Bilingual Ergonomics & Sensory-Friendly UI', desc: isAr ? 'دعم كامل للغتين العربية والإنجليزية، تبديل الاتجاهين (RTL/LTR)، وتباين ألوان مريح.' : 'Full Arabic & English localization, bidirectional layout mirroring, and accessible design.' },
  ];

  container.innerHTML = `
    <section>
      <div style="margin-bottom: var(--space-xl);">
        <h1>${escapeHtml(t('capabilities.title'))}</h1>
        <p>${escapeHtml(t('capabilities.subtitle'))}</p>
      </div>

      <div style="display: flex; flex-direction: column; gap: var(--space-md);">
        ${modules.map((m) => `
          <div class="card" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-sm); padding: var(--space-md) var(--space-lg);">
            <div style="display: flex; align-items: center; gap: var(--space-md); min-width: 0; flex: 1;">
              <span class="milestone-badge">#${m.num}</span>
              <div style="min-width: 0;">
                <h2 style="font-size: 1.05rem; margin-bottom: 2px;">${escapeHtml(m.name)}</h2>
                <p style="font-size: 0.88rem; margin-bottom: 0;">${escapeHtml(m.desc)}</p>
              </div>
            </div>
            <span class="badge badge-success">✅ ${escapeHtml(t('capabilities.status_active'))}</span>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

/**
 * View 6: About
 */
export function renderAboutView(container) {
  container.innerHTML = `
    <section class="card" style="margin-bottom: var(--space-xl); max-width: 920px; margin-inline: auto;">
      <h1>${escapeHtml(t('about.title'))}</h1>
      <p>${escapeHtml(t('about.intro'))}</p>

      <h2 style="margin-top: var(--space-lg); font-size: 1.25rem;">${escapeHtml(t('about.arch_title'))}</h2>
      <p>${escapeHtml(t('about.arch_intro'))}</p>
      <ul style="padding-inline-start: 1.5rem; color: var(--color-text-muted); margin-bottom: var(--space-md); line-height: 1.85;">
        <li>${escapeHtml(t('about.tier1'))}</li>
        <li>${escapeHtml(t('about.tier2'))}</li>
        <li>${escapeHtml(t('about.tier3'))}</li>
      </ul>

      <h2 style="margin-top: var(--space-lg); font-size: 1.25rem;">${escapeHtml(t('about.sec_title'))}</h2>
      <ul style="padding-inline-start: 1.5rem; color: var(--color-text-muted); line-height: 1.85;">
        <li>${escapeHtml(t('about.sec_pwd'))}</li>
        <li>${escapeHtml(t('about.sec_jwt'))}</li>
        <li>${escapeHtml(t('about.sec_auth'))}</li>
      </ul>
    </section>
  `;
}

/**
 * Fallback 404
 */
export function renderNotFoundView(container) {
  container.innerHTML = `
    <div class="empty-state-box">
      <div class="empty-state-icon" aria-hidden="true">🔍</div>
      <h1 class="empty-state-title" style="color: var(--color-danger);">
        ${i18n.isRTL() ? 'الصفحة غير موجودة (404)' : 'Page Not Found (404)'}
      </h1>
      <p class="empty-state-text">
        ${i18n.isRTL() ? 'المسار المطلوب غير موجود في النظام.' : 'The requested route does not exist.'}
      </p>
      <a href="#/" class="btn btn-primary">${escapeHtml(t('nav.home'))}</a>
    </div>
  `;
}
