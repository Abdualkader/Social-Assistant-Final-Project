/**
 * Social Assistant Platform - Client-side Router & Views
 * Week 5: Parent & Child Profile Module Implementation.
 * Includes complete profile management, child CRUD, ownership authorization,
 * empty states, and dashboard UI matching the project UI reference designs.
 */

import { api } from './api.js';
import { renderProfileComponent } from './components/profileComponent.js';
import { renderChildListComponent } from './components/childListComponent.js';
import { renderChildDetailsComponent } from './components/childDetailsComponent.js';
import { openChildModal } from './components/childFormComponent.js';

export const routes = {
  '/': renderHomeView,
  '/dashboard': (app) => renderDashboardView(app, { tab: 'overview' }),
  '/children': (app) => renderDashboardView(app, { tab: 'children' }),
  '/profile': (app) => renderDashboardView(app, { tab: 'profile' }),
  '/login': renderLoginView,
  '/register': renderRegisterView,
  '/modules': renderModulesView,
  '/about': renderAboutView,
};

export class Router {
  constructor(appElement) {
    this.app = appElement;
    this.currentRoute = null;
    this.protectedRoutes = ['/dashboard', '/children', '/profile'];
  }

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    window.addEventListener('auth:state-change', () => this.updateAuthNav());
    this.updateAuthNav();
    this.handleRoute();
  }

  handleRoute() {
    let rawHash = window.location.hash.slice(1) || '/';
    // Separate path from query params
    const [pathPart, queryPart] = rawHash.split('?');
    let hash = pathPart || '/';
    if (!hash.startsWith('/')) {
      hash = '/' + hash;
    }

    // Dynamic Route Detection: /children/:id
    const childDetailMatch = hash.match(/^\/children\/(\d+)$/);
    const isChildDetail = Boolean(childDetailMatch);
    const isProtected = this.protectedRoutes.includes(hash) || isChildDetail || hash.startsWith('/children');

    // 1. Guard protected routes
    if (isProtected && !api.isAuthenticated()) {
      window.location.hash = `#/login?redirect=${encodeURIComponent(hash)}`;
      return;
    }

    // 2. Redirect away from auth pages if already authenticated
    if ((hash === '/login' || hash === '/register') && api.isAuthenticated()) {
      window.location.hash = '#/dashboard';
      return;
    }

    this.currentRoute = hash;
    this.updateNavLinks(hash);
    this.updateAuthNav();

    // Check query params for tab if on /dashboard
    const queryParams = new URLSearchParams(queryPart || '');
    const tabParam = queryParams.get('tab');

    if (isChildDetail) {
      const childId = parseInt(childDetailMatch[1], 10);
      this.app.innerHTML = '';
      renderDashboardView(this.app, { tab: 'child-details', childId });
      return;
    }

    if (hash === '/children') {
      this.app.innerHTML = '';
      renderDashboardView(this.app, { tab: 'children' });
      return;
    }

    if (hash === '/profile') {
      this.app.innerHTML = '';
      renderDashboardView(this.app, { tab: 'profile' });
      return;
    }

    if (hash === '/dashboard') {
      this.app.innerHTML = '';
      renderDashboardView(this.app, { tab: tabParam || 'overview' });
      return;
    }

    const renderFunc = routes[hash] || renderNotFoundView;
    this.app.innerHTML = '';
    renderFunc(this.app);
  }

  updateNavLinks(currentHash) {
    document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
      const href = link.getAttribute('href').replace('#', '').split('?')[0] || '/';
      const isDashboardSubroute = currentHash.startsWith('/children') || currentHash.startsWith('/profile') || currentHash === '/dashboard';

      if (href === currentHash || (href === '/dashboard' && isDashboardSubroute)) {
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
    const dashboardLink = document.getElementById('nav-dashboard-link');

    if (api.isAuthenticated()) {
      const user = api.getUser();
      const role = api.getRole() || 'USER';

      if (dashboardLink) {
        dashboardLink.style.display = 'inline-block';
      }

      if (authContainer) {
        authContainer.innerHTML = `
          <div class="user-badge-chip">
            <span style="font-size: 1.1rem;">👤</span>
            <span>${user?.name || user?.email || 'User'}</span>
            <span class="role-tag ${role.toLowerCase()}">${role}</span>
          </div>
          <button class="btn btn-outline btn-sm" id="btn-logout" title="Sign out of your account">
            Sign Out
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
      if (dashboardLink) {
        dashboardLink.style.display = 'none';
      }

      if (authContainer) {
        authContainer.innerHTML = `
          <a href="#/login" class="btn btn-outline btn-sm" id="btn-nav-login">Sign In</a>
          <a href="#/register" class="btn btn-primary btn-sm" id="btn-nav-register">Create Account</a>
        `;
      }
    }
  }
}

/**
 * View 1: Home View
 */
export function renderHomeView(container) {
  container.innerHTML = `
    <!-- Hero Section -->
    <section class="hero-card">
      <div class="hero-tag">
        <span>🎓 University Graduation Project</span>
        <span>•</span>
        <span>Week 5: Parent & Child Profiles Active</span>
      </div>
      <h1 class="hero-title">Social Assistant Platform for Parents of Children with Autism Spectrum Disorder</h1>
      <p class="hero-description">
        A dedicated, sensory-friendly web platform empowering parents and specialists to manage child profiles,
        guide structured daily routines, observe behavioral patterns, and access supportive AI assistance.
      </p>
      <div style="margin-top: var(--space-lg); display: flex; gap: var(--space-sm); flex-wrap: wrap;">
        <a href="#/register" class="btn btn-primary">Get Started as a Parent</a>
        <a href="#/login" class="btn btn-outline">Sign In to Dashboard</a>
      </div>
    </section>

    <!-- Backend Connection Status Panel -->
    <section class="health-panel" aria-labelledby="health-heading">
      <div class="health-header">
        <div>
          <h2 id="health-heading" style="font-size: 1.25rem; margin-bottom: 2px;">Backend API Connection Status</h2>
          <p style="font-size: 0.875rem; margin-bottom: 0;">Target Endpoint: <code>GET /api/health/</code></p>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <span id="health-badge" class="badge badge-warning">
            <span class="status-dot loading"></span>
            <span id="health-status-text">Checking connection...</span>
          </span>
          <button id="btn-recheck-health" class="btn btn-outline btn-sm" aria-label="Recheck API connection">
            🔄 Test Again
          </button>
        </div>
      </div>

      <div id="health-details-container" style="display: none;">
        <div id="health-alert-box"></div>
        <p style="font-size: 0.8rem; margin-bottom: 6px; font-weight: 600; color: var(--color-text-muted);">
          API Response Payload:
        </p>
        <pre id="health-raw-output" class="health-details">Loading...</pre>
      </div>
    </section>

    <!-- Platform Highlights Cards -->
    <section aria-labelledby="highlights-heading">
      <div style="margin-bottom: var(--space-md);">
        <h2 id="highlights-heading" style="font-size: 1.5rem;">Core Beneficiaries & Features</h2>
        <p>Designed around the collaborative needs of families, educators, and developmental specialists.</p>
      </div>

      <div class="card-grid">
        <article class="card">
          <div class="card-header">
            <div class="card-icon blue">👨‍👩‍👧</div>
            <span class="badge badge-neutral">Primary Role</span>
          </div>
          <h3>Parent & Child Management</h3>
          <p>
            Create detailed profiles for your children, record ASD developmental stages, document sensory triggers,
            and monitor individualized routines in one unified location.
          </p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon teal">🧩</div>
            <span class="badge badge-neutral">Upcoming Week 6</span>
          </div>
          <h3>Curated Activities</h3>
          <p>
            Structured developmental games tailored for cognitive, communication, and motor progression
            with difficulty levels matching each child's needs.
          </p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon purple">🤖</div>
            <span class="badge badge-neutral">Upcoming Week 9</span>
          </div>
          <h3>AI Parenting Guidance</h3>
          <p>
            Context-aware conversational companion providing structured parenting strategies, behavioral suggestions,
            and sensory adaptations with mandatory clinical safeguards.
          </p>
        </article>
      </div>
    </section>
  `;

  // Attach live health check listener
  const recheckBtn = container.querySelector('#btn-recheck-health');
  if (recheckBtn) {
    recheckBtn.addEventListener('click', () => performHealthCheck());
  }

  // Trigger initial background health check
  performHealthCheck();
}

/**
 * Health check querying
 */
async function performHealthCheck() {
  const badge = document.getElementById('health-badge');
  const statusText = document.getElementById('health-status-text');
  const detailsContainer = document.getElementById('health-details-container');
  const alertBox = document.getElementById('health-alert-box');
  const rawOutput = document.getElementById('health-raw-output');

  if (!badge || !statusText) return;

  badge.className = 'badge badge-warning';
  badge.innerHTML = '<span class="status-dot loading"></span><span>Connecting...</span>';
  if (detailsContainer) detailsContainer.style.display = 'block';
  if (rawOutput) rawOutput.textContent = 'Connecting to backend...';

  const result = await api.checkHealth();

  if (result.success) {
    badge.className = 'badge badge-success';
    badge.innerHTML = `<span class="status-dot success"></span><span>Online (${result.responseTimeMs}ms)</span>`;

    if (alertBox) {
      alertBox.innerHTML = `
        <div class="alert alert-success">
          <div>
            <strong>Backend Connection Established!</strong>
            <div>Django 5.2 backend is online with JWT authentication & Week 5 Child/Profile endpoints.</div>
          </div>
        </div>
      `;
    }

    if (rawOutput) {
      rawOutput.textContent = JSON.stringify(result.data, null, 2);
    }
  } else {
    badge.className = 'badge badge-danger';
    badge.innerHTML = '<span class="status-dot danger"></span><span>Offline</span>';

    if (alertBox) {
      alertBox.innerHTML = `
        <div class="alert alert-danger">
          <div>
            <strong>Unable to connect to the backend server.</strong>
            <div>Make sure the Django backend is running at <code>http://127.0.0.1:8000</code>.</div>
            <div style="font-size: 0.8rem; margin-top: 4px; color: #7f1d1d;">Error: ${result.error || 'Network error'}</div>
          </div>
        </div>
      `;
    }

    if (rawOutput) {
      rawOutput.textContent = JSON.stringify({
        error: result.error,
        target_endpoint: `${api.baseUrl}/health/`,
        troubleshooting: [
          'Verify backend is running: python backend/manage.py runserver',
          'Verify CORS headers allow frontend origin',
          'Check that port 8000 is open and listening'
        ]
      }, null, 2);
    }
  }
}

/**
 * View: User Login (Matching UI Image صورة1.png - Split Screen with Cute Hero Illustration)
 */
export function renderLoginView(container) {
  container.innerHTML = `
    <div class="split-login-wrapper">
      <!-- Left Illustration Side (Matching صورة1.png) -->
      <div class="split-login-banner">
        <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.7); backdrop-filter: blur(8px); padding: 6px 14px; border-radius: 9999px; font-size: 0.85rem; font-weight: 700; color: var(--color-primary); box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
          <span>💙</span>
          <span>Social Assistant Platform</span>
        </div>

        <h2 style="font-size: 2.2rem; font-weight: 800; color: #1e1b4b; margin-top: 1rem; margin-bottom: 0.5rem; line-height: 1.2;">
          Guiding Every Step of Your Child's Growth
        </h2>
        <p style="font-size: 1rem; color: #4338ca; max-width: 440px; margin-bottom: 1.5rem; line-height: 1.6;">
          An empathetic, structured environment for tracking routines, sensory observations, and developmental milestones.
        </p>

        <!-- Illustration from UI reference image صورة1.png -->
        <img
          src="img/login_hero.png"
          alt="Illustration of a happy boy playing with building blocks"
          class="split-login-hero-img"
          onerror="this.style.display='none'"
        >
      </div>

      <!-- Right Form Side (Matching صورة1.png) -->
      <div class="split-login-form-side">
        <div class="split-login-form-box">
          <div style="margin-bottom: 1.75rem;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.5rem;">
              <span style="font-size: 2rem;">🧩</span>
              <h1 style="font-size: 1.75rem; font-weight: 800; color: #0f172a; margin-bottom: 0;">
                Welcome Back 👋
              </h1>
            </div>
            <p style="font-size: 0.95rem; color: #64748b; margin-bottom: 0;">
              Please sign in to access your child's profile and progress
            </p>
          </div>

          <div id="login-alert-container"></div>

          <form id="login-form" novalidate>
            <div class="form-group">
              <label for="login-email" class="form-label">Email Address <span class="required">*</span></label>
              <input
                type="email"
                id="login-email"
                name="email"
                class="form-input"
                placeholder="e.g. sarah.parent@example.com"
                required
                autocomplete="email"
              >
            </div>

            <div class="form-group">
              <label for="login-password" class="form-label">Password <span class="required">*</span></label>
              <input
                type="password"
                id="login-password"
                name="password"
                class="form-input"
                placeholder="Enter your password"
                required
                autocomplete="current-password"
              >
            </div>

            <div class="form-group">
              <label for="login-role" class="form-label">Signing In As</label>
              <select id="login-role" class="form-select">
                <option value="PARENT">Parent / Primary Caregiver</option>
                <option value="SPECIALIST">Teacher / Behavioral Specialist</option>
                <option value="ADMINISTRATOR">Platform Administrator</option>
              </select>
            </div>

            <div style="margin-bottom: 1.5rem; margin-top: 1rem;">
              <button type="submit" id="btn-login-submit" class="btn btn-primary btn-block" style="padding: 14px; font-size: 1rem; border-radius: 12px;">
                Sign In
              </button>
            </div>
          </form>

          <!-- Quick Demo Credentials for Evaluation & Testing -->
          <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 12px 16px; margin-bottom: 1.5rem;">
            <div style="font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 8px;">
              💡 Quick Demo Accounts (Click to Autofill):
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-parent" style="font-size: 0.8rem; padding: 4px 10px;">
                👨‍👧 Sarah (Parent)
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-specialist" style="font-size: 0.8rem; padding: 4px 10px;">
                👩‍🏫 Dr. Khalid (Specialist)
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-fill-admin" style="font-size: 0.8rem; padding: 4px 10px;">
                ⚙️ Admin
              </button>
            </div>
          </div>

          <div class="auth-footer" style="text-align: center; color: #64748b; font-size: 0.9rem;">
            Don't have an account yet? <a href="#/register" style="color: var(--color-primary); font-weight: 600; text-decoration: none;">Create one here</a>
          </div>
        </div>
      </div>
    </div>
  `;

  // Quick fill demo buttons
  const emailInput = container.querySelector('#login-email');
  const passInput = container.querySelector('#login-password');
  const roleSelect = container.querySelector('#login-role');

  container.querySelector('#btn-fill-parent')?.addEventListener('click', () => {
    emailInput.value = 'sarah.parent@example.com';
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

  // Handle Login submission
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
        <div class="alert alert-danger" style="margin-bottom: var(--space-md);">
          Please provide both email address and password.
        </div>
      `;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Signing in...';

    try {
      const response = await api.login(email, password);
      if (response.success) {
        alertContainer.innerHTML = `
          <div class="alert alert-success" style="margin-bottom: var(--space-md);">
            Login successful! Redirecting to parent dashboard...
          </div>
        `;
        setTimeout(() => {
          window.location.hash = '#/dashboard';
        }, 600);
      }
    } catch (err) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger" style="margin-bottom: var(--space-md);">
          ${err.message || 'Invalid email or password.'}
        </div>
      `;
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Sign In';
    }
  });
}

/**
 * View: User Registration
 */
export function renderRegisterView(container) {
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card" style="max-width: 500px;">
        <div class="auth-header">
          <div class="auth-icon" aria-hidden="true">📝</div>
          <h1 class="auth-title">Create an Account</h1>
          <p class="auth-subtitle">Join the Social Assistant support network</p>
        </div>

        <div id="register-alert-container"></div>

        <form id="register-form" novalidate>
          <div class="form-group">
            <label for="reg-name" class="form-label">Full Name <span class="required">*</span></label>
            <input
              type="text"
              id="reg-name"
              name="name"
              class="form-input"
              placeholder="e.g. Sarah Al-Mansoor"
              required
            >
          </div>

          <div class="form-group">
            <label for="reg-email" class="form-label">Email Address <span class="required">*</span></label>
            <input
              type="email"
              id="reg-email"
              name="email"
              class="form-input"
              placeholder="e.g. sarah.parent@example.com"
              required
              autocomplete="email"
            >
          </div>

          <div class="form-group">
            <label for="reg-password" class="form-label">Password <span class="required">*</span></label>
            <input
              type="password"
              id="reg-password"
              name="password"
              class="form-input"
              placeholder="Minimum 8 characters"
              required
              autocomplete="new-password"
            >
            <div class="form-hint">At least 8 characters with letters and numbers.</div>
          </div>

          <div class="form-group">
            <label for="reg-role" class="form-label">I am registering as: <span class="required">*</span></label>
            <select id="reg-role" name="role" class="form-select" required>
              <option value="PARENT">Parent / Primary Caregiver</option>
              <option value="SPECIALIST">Teacher / Behavioral Specialist</option>
            </select>
          </div>

          <div class="form-group">
            <label for="reg-phone" class="form-label">Phone Number (Optional)</label>
            <input
              type="tel"
              id="reg-phone"
              name="phone_number"
              class="form-input"
              placeholder="e.g. +966 50 123 4567"
            >
          </div>

          <div style="margin-bottom: var(--space-md); margin-top: var(--space-lg);">
            <button type="submit" id="btn-register-submit" class="btn btn-primary btn-block">
              Register Account
            </button>
          </div>
        </form>

        <div class="auth-footer">
          Already have an account? <a href="#/login">Sign In here</a>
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
        <div class="alert alert-danger" style="margin-bottom: var(--space-md);">
          Please fill in all required fields (Name, Email, Password).
        </div>
      `;
      return;
    }

    if (password.length < 8) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger" style="margin-bottom: var(--space-md);">
          Password must be at least 8 characters long.
        </div>
      `;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Creating account...';

    try {
      const response = await api.register({
        name,
        email,
        password,
        role,
        phone_number: phoneNumber || undefined,
      });

      if (response.success) {
        alertContainer.innerHTML = `
          <div class="alert alert-success" style="margin-bottom: var(--space-md);">
            Account registered successfully! Redirecting to dashboard...
          </div>
        `;
        setTimeout(() => {
          window.location.hash = '#/dashboard';
        }, 700);
      }
    } catch (err) {
      let errorMsg = err.message || 'Registration failed.';
      if (err.details && typeof err.details === 'object') {
        const detailsList = Object.entries(err.details)
          .map(([field, msgs]) => `<li><strong>${field}:</strong> ${Array.isArray(msgs) ? msgs.join(', ') : msgs}</li>`)
          .join('');
        errorMsg = `<ul style="margin: 0; padding-left: 1.25rem;">${detailsList}</ul>`;
      }

      alertContainer.innerHTML = `
        <div class="alert alert-danger" style="margin-bottom: var(--space-md);">
          ${errorMsg}
        </div>
      `;
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Register Account';
    }
  });
}

/**
 * View: Comprehensive Parent Dashboard (Matching UI Image صورة2.png)
 * Handles Parent Dashboard Area:
 *  - Overview (Daily recommendations, child summary, progress widgets)
 *  - My Profile (Profile form, view & update)
 *  - My Children (Child list, add child modal, edit child modal, child details)
 */
export async function renderDashboardView(container, { tab = 'overview', childId = null } = {}) {
  let user = api.getUser();
  const role = api.getRole() || 'USER';

  // State
  let childrenList = [];
  let currentTab = tab;
  let activeChildId = childId;

  // Render Base Shell Layout (Sidebar on left, Main Area on right)
  container.innerHTML = `
    <div class="dashboard-app-container">
      <!-- Left Navigation Sidebar (Matching صورة2.png) -->
      <aside class="dashboard-sidebar" role="navigation" aria-label="Dashboard Sidebar">
        <div class="sidebar-brand-box">
          <div class="sidebar-brand-icon">💙</div>
          <div>
            <div class="sidebar-brand-title">Social Assistant</div>
            <div style="font-size: 0.72rem; color: #94a3b8; font-weight: 500;">ASD Care Platform</div>
          </div>
        </div>

        <ul class="sidebar-nav-list">
          <li>
            <button class="sidebar-nav-item ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">
              <span class="nav-icon">🏠</span>
              <span>Dashboard</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'children' || currentTab === 'child-details' ? 'active' : ''}" data-tab="children">
              <span class="nav-icon">👶</span>
              <span style="flex: 1;">My Children</span>
              <span id="sidebar-child-count" class="badge badge-primary" style="font-size: 0.7rem; padding: 2px 7px; display: none;">0</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item ${currentTab === 'profile' ? 'active' : ''}" data-tab="profile">
              <span class="nav-icon">👤</span>
              <span>My Profile</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item" data-tab="activities" style="opacity: 0.65;">
              <span class="nav-icon">🧩</span>
              <span style="flex: 1;">Activities</span>
              <span class="badge badge-neutral" style="font-size: 0.65rem;">Week 6</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item" data-tab="behavior" style="opacity: 0.65;">
              <span class="nav-icon">📊</span>
              <span style="flex: 1;">Behavior</span>
              <span class="badge badge-neutral" style="font-size: 0.65rem;">Week 8</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item" data-tab="assistant" style="opacity: 0.65;">
              <span class="nav-icon">🤖</span>
              <span style="flex: 1;">AI Assistant</span>
              <span class="badge badge-neutral" style="font-size: 0.65rem;">Week 9</span>
            </button>
          </li>
          <li>
            <button class="sidebar-nav-item" data-tab="community" style="opacity: 0.65;">
              <span class="nav-icon">👥</span>
              <span style="flex: 1;">Community</span>
              <span class="badge badge-neutral" style="font-size: 0.65rem;">Week 14</span>
            </button>
          </li>
        </ul>

        <!-- Bottom User Profile Summary & Logout -->
        <div style="border-top: 1px solid #f1f5f9; padding-top: 1rem; margin-top: auto;">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.75rem; padding: 0 4px;">
            <div class="dash-avatar-small" style="font-size: 0.95rem; font-weight: 700;">
              ${user?.name ? user.name[0].toUpperCase() : '👤'}
            </div>
            <div style="overflow: hidden;">
              <div style="font-size: 0.85rem; font-weight: 700; color: #1e293b; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;">
                ${user?.name || user?.email || 'Parent'}
              </div>
              <span class="role-tag ${role.toLowerCase()}" style="font-size: 0.65rem; padding: 1px 6px;">
                ${role}
              </span>
            </div>
          </div>
          <button class="sidebar-logout-btn" id="btn-sidebar-logout">
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <!-- Main Dashboard Content Area -->
      <main class="dashboard-main-area">
        <!-- Top Bar (Greeting, quick add child, user pill) -->
        <div class="dash-topbar">
          <div>
            <h1 class="dash-greeting-title">
              Hello, ${user?.name ? user.name.split(' ')[0] : 'Parent'} 👋
            </h1>
            <p class="dash-greeting-subtitle">
              Here is your daily family progress and developmental center
            </p>
          </div>

          <div class="dash-header-right">
            <button id="btn-quick-add-child" class="btn btn-primary btn-sm" style="display: flex; align-items: center; gap: 6px;">
              <span>+</span>
              <span>Add Child</span>
            </button>

            <div class="dash-notif-btn" title="System Notifications">
              <span>🔔</span>
              <span class="dash-notif-badge">1</span>
            </div>

            <div class="dash-user-pill">
              <div class="dash-avatar-small">
                ${user?.name ? user.name[0].toUpperCase() : '👤'}
              </div>
              <span style="font-size: 0.9rem;">${user?.name ? user.name.split(' ')[0] : 'Account'}</span>
            </div>
          </div>
        </div>

        <!-- Dynamic Content Mount Area -->
        <div id="dashboard-tab-content">
          <div class="loading-placeholder">
            <div class="spinner"></div>
            <p>Loading your dashboard...</p>
          </div>
        </div>
      </main>
    </div>
  `;

  // Attach Sidebar Sign Out
  container.querySelector('#btn-sidebar-logout')?.addEventListener('click', async () => {
    await api.logout();
    window.location.hash = '#/login';
  });

  // Attach Quick Add Child Button
  container.querySelector('#btn-quick-add-child')?.addEventListener('click', () => {
    openChildModal({
      onSaved: async (savedChild) => {
        await refreshChildren();
        if (currentTab === 'children') {
          renderTabContent('children');
        } else {
          window.location.hash = `#/children/${savedChild.id}`;
        }
      }
    });
  });

  // Attach Sidebar Navigation clicks
  container.querySelectorAll('.sidebar-nav-item').forEach((item) => {
    item.addEventListener('click', () => {
      const targetTab = item.getAttribute('data-tab');
      if (['activities', 'behavior', 'assistant', 'community'].includes(targetTab)) {
        showUpcomingFeatureAlert(targetTab);
        return;
      }

      if (targetTab === 'overview') {
        window.location.hash = '#/dashboard';
      } else if (targetTab === 'children') {
        window.location.hash = '#/children';
      } else if (targetTab === 'profile') {
        window.location.hash = '#/profile';
      }
    });
  });

  // Load Initial Children & Profile Data
  await refreshChildren();

  // Render initial tab content
  renderTabContent(currentTab, activeChildId);

  // Helper: Refresh children from API
  async function refreshChildren() {
    try {
      const res = await api.getChildren();
      if (res.success && Array.isArray(res.data)) {
        childrenList = res.data;
        const countBadge = container.querySelector('#sidebar-child-count');
        if (countBadge) {
          countBadge.textContent = childrenList.length;
          countBadge.style.display = 'inline-block';
        }
      }
    } catch (err) {
      console.error('Failed to load children list', err);
    }
  }

  // Helper: Render Tab Content
  function renderTabContent(tabName, specificChildId = null) {
    currentTab = tabName;
    const contentArea = container.querySelector('#dashboard-tab-content');
    if (!contentArea) return;

    // Update active state in sidebar
    container.querySelectorAll('.sidebar-nav-item').forEach((item) => {
      const t = item.getAttribute('data-tab');
      if (t === tabName || (tabName === 'child-details' && t === 'children')) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    if (tabName === 'overview') {
      renderOverviewTab(contentArea);
    } else if (tabName === 'children') {
      renderChildrenTab(contentArea);
    } else if (tabName === 'child-details') {
      renderChildDetailsTab(contentArea, specificChildId);
    } else if (tabName === 'profile') {
      renderProfileTab(contentArea);
    }
  }

  // Sub-Tab 1: Overview (Matching صورة2.png)
  function renderOverviewTab(mount) {
    const firstChild = childrenList[0];
    const childName = firstChild ? firstChild.name : 'Your Child';

    mount.innerHTML = `
      <!-- Dashboard 2-Column Content Grid (Matching صورة2.png) -->
      <div class="dash-content-grid">
        <!-- Left Column: Recommendation & Quick Children List -->
        <div>
          <!-- Today's Recommendation Banner (Matching صورة2.png) -->
          <div class="recommendation-card" style="margin-bottom: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
              <span class="badge badge-warning" style="font-size: 0.75rem;">⭐ Daily Spotlight</span>
              <span style="font-size: 0.85rem; color: #64748b;">15 mins recommended</span>
            </div>

            <img
              src="img/dashboard_preview.png"
              alt="Daily recommendation activity"
              class="recommendation-banner-img"
              onerror="this.style.display='none'"
            >

            <h2 class="recommendation-title">
              Morning Sensory Calm & Color Block Sorting
            </h2>
            <p class="recommendation-desc">
              Recommended activity for <strong>${escapeHtml(childName)}</strong> today.
              Helps transition from morning awakeness to focused quiet play with gentle bilateral stimulation.
            </p>

            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
              <button class="btn btn-primary" onclick="alert('Activity Library will be integrated in Week 6!')">
                Start Activity
              </button>
              <button class="btn btn-outline" id="btn-goto-children-from-banner">
                View ${escapeHtml(childName)}'s Profile
              </button>
            </div>
          </div>

          <!-- Quick Children Overview Section -->
          <div class="card" style="padding: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
              <div>
                <h3 style="font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
                  Registered Children Profiles
                </h3>
                <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 0;">
                  Manage and monitor developmental levels
                </p>
              </div>
              <button id="btn-overview-add-child" class="btn btn-outline btn-sm">
                + Add Child
              </button>
            </div>

            ${childrenList.length === 0 ? `
              <div style="text-align: center; padding: 2rem 1rem; background-color: #f8fafc; border-radius: 12px; border: 1px dashed #cbd5e1;">
                <div style="font-size: 2rem; margin-bottom: 6px;">👶</div>
                <div style="font-weight: 600; color: #334155; margin-bottom: 4px;">No children registered yet</div>
                <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 12px;">Add your child to unlock personalized routines & sensory tracking.</p>
                <button id="btn-first-child-cta" class="btn btn-primary btn-sm">+ Register Child</button>
              </div>
            ` : `
              <div style="display: flex; flex-direction: column; gap: 10px;">
                ${childrenList.map(c => `
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; background-color: #f8fafc; border: 1px solid #eef2f6; border-radius: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                      <div class="child-avatar-badge" style="width: 40px; height: 40px; font-size: 1.2rem;">
                        ${c.name ? c.name[0].toUpperCase() : '👶'}
                      </div>
                      <div>
                        <div style="font-weight: 700; color: #0f172a; font-size: 0.95rem;">${escapeHtml(c.name)}</div>
                        <div style="font-size: 0.8rem; color: #64748b;">
                          ${c.relationship_display || c.relationship} • ${c.diagnosis_display || c.diagnosis_info}
                        </div>
                      </div>
                    </div>
                    <a href="#/children/${c.id}" class="btn btn-outline btn-sm" style="font-size: 0.8rem;">
                      Profile &rarr;
                    </a>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>

        <!-- Right Column: Stats & Progress Widgets (Matching صورة2.png) -->
        <div>
          <!-- Stat Card 1: Activities Completed -->
          <div class="stat-widget-card">
            <div class="stat-widget-icon" style="background-color: #2dd4bf;">
              ✓
            </div>
            <div class="stat-widget-content">
              <div class="stat-widget-title">ACTIVITIES COMPLETED</div>
              <div class="stat-widget-number">0 / 4</div>
              <div class="stat-widget-sub">Daily target ready for Week 6</div>
            </div>
          </div>

          <!-- Stat Card 2: Children Count -->
          <div class="stat-widget-card">
            <div class="stat-widget-icon" style="background-color: #818cf8;">
              👶
            </div>
            <div class="stat-widget-content">
              <div class="stat-widget-title">REGISTERED CHILDREN</div>
              <div class="stat-widget-number">${childrenList.length}</div>
              <div class="stat-widget-sub">Active profiles under your care</div>
            </div>
          </div>

          <!-- Progress Widget (Matching صورة2.png) -->
          <div class="progress-widget-card">
            <div class="progress-widget-header">
              <div class="progress-widget-title">Weekly Skill Balance</div>
              <span class="badge badge-neutral" style="font-size: 0.75rem;">Preview</span>
            </div>

            <div class="progress-row-item">
              <div class="progress-row-icon pink">🗣️</div>
              <div class="progress-row-body">
                <div class="progress-label-wrap">
                  <span>Social & Speech Communication</span>
                  <span>75%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: 75%; background-color: #ec4899;"></div>
                </div>
              </div>
            </div>

            <div class="progress-row-item">
              <div class="progress-row-icon orange">🎨</div>
              <div class="progress-row-body">
                <div class="progress-label-wrap">
                  <span>Sensory Processing</span>
                  <span>60%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: 60%; background-color: #f97316;"></div>
                </div>
              </div>
            </div>

            <div class="progress-row-item">
              <div class="progress-row-icon yellow">🧩</div>
              <div class="progress-row-body">
                <div class="progress-label-wrap">
                  <span>Fine Motor & Puzzles</span>
                  <span>45%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: 45%; background-color: #eab308;"></div>
                </div>
              </div>
            </div>

            <div class="progress-row-item">
              <div class="progress-row-icon teal">🌿</div>
              <div class="progress-row-body">
                <div class="progress-label-wrap">
                  <span>Calm Routine Completion</span>
                  <span>80%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: 80%; background-color: #14b8a6;"></div>
                </div>
              </div>
            </div>

            <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; font-size: 0.8rem; color: #64748b;">
              💡 Progress metrics calculation engine will be activated in Week 11.
            </div>
          </div>
        </div>
      </div>
    `;

    // Attach button listeners
    mount.querySelector('#btn-goto-children-from-banner')?.addEventListener('click', () => {
      if (firstChild) {
        window.location.hash = `#/children/${firstChild.id}`;
      } else {
        window.location.hash = '#/children';
      }
    });

    mount.querySelectorAll('#btn-overview-add-child, #btn-first-child-cta').forEach(btn => {
      btn.addEventListener('click', () => {
        openChildModal({
          onSaved: async (savedChild) => {
            await refreshChildren();
            renderTabContent('overview');
          }
        });
      });
    });
  }

  // Sub-Tab 2: My Children List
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
      onViewChild: (childId) => {
        window.location.hash = `#/children/${childId}`;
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
      onDeleteChild: async (childId) => {
        try {
          await api.deleteChild(childId);
          await refreshChildren();
          renderChildrenTab(mount);
        } catch (err) {
          alert(err.message || 'Failed to delete child profile.');
        }
      }
    });
  }

  // Sub-Tab 3: Child Details (Central Location & Placeholders per Section 9)
  function renderChildDetailsTab(mount, childId) {
    renderChildDetailsComponent(mount, childId, {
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
        // Confirmation is handled inside childDetailsComponent or custom modal
        if (confirm(`Are you sure you want to delete the profile for ${child.name}?`)) {
          api.deleteChild(child.id)
            .then(async () => {
              await refreshChildren();
              window.location.hash = '#/children';
            })
            .catch(err => {
              alert(err.message || 'Failed to delete child.');
            });
        }
      }
    });
  }

  // Sub-Tab 4: Parent Profile
  async function renderProfileTab(mount) {
    mount.innerHTML = `
      <div class="loading-placeholder">
        <div class="spinner"></div>
        <p>Loading your profile details...</p>
      </div>
    `;

    try {
      const res = await api.getProfile();
      if (res.success && res.data) {
        user = res.data.user || res.data;
      }
    } catch (e) {
      console.warn('Could not refresh profile from server, using local session state', e);
    }

    renderProfileComponent(mount, {
      user,
      onProfileUpdated: (updatedUser) => {
        user = updatedUser;
        // Update header greeting if present
        const greeting = container.querySelector('.dash-greeting-title');
        if (greeting && user.name) {
          greeting.textContent = `Hello, ${user.name.split(' ')[0]} 👋`;
        }
      }
    });
  }

  function showUpcomingFeatureAlert(featureKey) {
    const featureNames = {
      activities: 'Activity Library (Scheduled for Week 6-7)',
      behavior: 'Behavior Observations & Routines (Scheduled for Week 8)',
      assistant: 'AI Guidance Assistant (Scheduled for Week 9-10)',
      community: 'Community Forum & Support Groups (Scheduled for Week 14)',
    };
    alert(`ℹ️ Upcoming Module: ${featureNames[featureKey] || 'This feature'} is part of the planned roadmap.`);
  }
}

/**
 * View: 16-Week Implementation Roadmap
 */
export function renderModulesView(container) {
  const modules = [
    { num: 1, name: "Project Initialization", status: "Completed (Week 1)", desc: "Project structure, frontend/backend separation, API health check." },
    { num: 2, name: "Database Design & Schema", status: "Completed (Week 2)", desc: "3NF relational models for users, children, activities, and logs." },
    { num: 3, name: "Backend Architecture & API", status: "Completed (Week 3)", desc: "Service abstractions, serializers, REST endpoints, and error envelopes." },
    { num: 4, name: "Authentication & RBAC", status: "Completed (Week 4)", desc: "Secure password hashing, JWT auth, and role-based permissions." },
    { num: 5, name: "Parent & Child Profiles", status: "Active (Week 5)", desc: "Profile viewing/editing, child CRUD, ownership authorization, sensory fields." },
    { num: 6, name: "Activity Library", status: "Upcoming (Week 6)", desc: "Curated developmental exercises with categories and objectives." },
    { num: 7, name: "Activity Assignment & Logs", status: "Upcoming (Week 7)", desc: "Scheduling, completion logging, scoring, and feedback." },
    { num: 8, name: "Behavior Tracking", status: "Upcoming (Week 8)", desc: "Behavioral incidents, intensity scales, and intervention records." },
    { num: 9, name: "AI Assistant Integration", status: "Upcoming (Week 9)", desc: "Generative AI conversational guidance with medical disclaimers." },
    { num: 10, name: "AI Safety & Personalization", status: "Upcoming (Week 10)", desc: "Context injection, safety guardrails, and audit history." },
    { num: 11, name: "Progress Analytics", status: "Upcoming (Week 11)", desc: "Data processing with Pandas/NumPy for trend calculations." },
    { num: 12, name: "Progress Report Generation", status: "Upcoming (Week 12)", desc: "Periodic summary reports for parents and care teams." },
    { num: 13, name: "Teacher/Specialist Dashboard", status: "Upcoming (Week 13)", desc: "Authorized monitoring portal for linked children." },
    { num: 14, name: "Community & Help Center", status: "Upcoming (Week 14)", desc: "Peer support forum, moderation, and FAQ guidance." },
    { num: 15, name: "System Integration & Security", status: "Upcoming (Week 15)", desc: "End-to-end testing, validation, and vulnerability checks." },
    { num: 16, name: "Finalization & Presentation", status: "Upcoming (Week 16)", desc: "Demo seeding, presentation packaging, and deployment." },
  ];

  container.innerHTML = `
    <section>
      <div style="margin-bottom: var(--space-xl);">
        <h2>16-Week Implementation Roadmap</h2>
        <p>Following strict incremental delivery standards for university graduation projects.</p>
      </div>

      <div style="display: flex; flex-direction: column; gap: var(--space-md);">
        ${modules.map(m => `
          <div class="card" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-sm); padding: var(--space-md) var(--space-lg);">
            <div style="display: flex; align-items: center; gap: var(--space-md);">
              <span class="milestone-badge">#${m.num}</span>
              <div>
                <h3 style="font-size: 1.1rem; margin-bottom: 2px;">${m.name}</h3>
                <p style="font-size: 0.875rem; margin-bottom: 0;">${m.desc}</p>
              </div>
            </div>
            <div>
              <span class="badge ${m.num <= 5 ? (m.num === 5 ? 'badge-primary' : 'badge-success') : 'badge-neutral'}">
                ${m.num < 5 ? '✅ ' + m.status : (m.num === 5 ? '🔵 ' + m.status : '⏳ ' + m.status)}
              </span>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

/**
 * View 3: About View
 */
export function renderAboutView(container) {
  container.innerHTML = `
    <section class="card" style="margin-bottom: var(--space-xl);">
      <h2>About the Project</h2>
      <p>
        The <strong>Social Assistant Platform for Parents of Children with Autism Spectrum Disorder (ASD)</strong>
        is a university graduation project built to bridge the gap between home-based behavioral tracking and
        specialist-guided developmental interventions.
      </p>

      <h3 style="margin-top: var(--space-lg);">Architecture Principles</h3>
      <p>
        The system employs a strict <strong>Three-Tier Decoupled Architecture</strong>:
      </p>
      <ul style="padding-left: 1.5rem; color: var(--color-text-muted); margin-bottom: var(--space-md); line-height: 1.8;">
        <li><strong>Presentation Tier:</strong> Clean, component-based HTML/CSS/JS frontend focused on sensory safety and accessibility.</li>
        <li><strong>Application Tier:</strong> Python/Django REST Framework backend handling API endpoints, business logic, and security.</li>
        <li><strong>Data Tier:</strong> Normalized 3NF Relational Database (SQLite/MySQL) ensuring data integrity and strict role-based access.</li>
      </ul>

      <h3 style="margin-top: var(--space-lg);">Security & Privacy</h3>
      <ul style="padding-left: 1.5rem; color: var(--color-text-muted); line-height: 1.8;">
        <li><strong>Password Security:</strong> Cryptographic password hashing using PBKDF2/SHA256 with salt.</li>
        <li><strong>JWT Tokens:</strong> Stateless JSON Web Tokens signed with server secrets and time-limited expiration.</li>
        <li><strong>Ownership Authorization:</strong> Strict backend permission enforcement preventing horizontal privilege escalation between parents.</li>
      </ul>
    </section>
  `;
}

/**
 * Fallback 404 View
 */
export function renderNotFoundView(container) {
  container.innerHTML = `
    <div class="loading-placeholder">
      <h2 style="color: var(--color-danger);">Page Not Found (404)</h2>
      <p>The requested view route does not exist.</p>
      <a href="#/" class="btn btn-primary">Return Home</a>
    </div>
  `;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
