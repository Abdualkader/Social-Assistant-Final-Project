/**
 * Social Assistant Platform - Client-side Router & Views
 * Week 4: Authentication, Role-Based Access Control, and Protected Routes.
 */

import { api } from './api.js';

export const routes = {
  '/': renderHomeView,
  '/dashboard': renderDashboardView,
  '/login': renderLoginView,
  '/register': renderRegisterView,
  '/modules': renderModulesView,
  '/about': renderAboutView,
};

export class Router {
  constructor(appElement) {
    this.app = appElement;
    this.currentRoute = null;
    this.protectedRoutes = ['/dashboard'];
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
    const [pathPart] = rawHash.split('?');
    let hash = pathPart || '/';
    if (!hash.startsWith('/')) {
      hash = '/' + hash;
    }

    // 1. Guard protected routes
    if (this.protectedRoutes.includes(hash) && !api.isAuthenticated()) {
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

    const renderFunc = routes[hash] || renderNotFoundView;
    this.app.innerHTML = '';
    renderFunc(this.app);
  }

  updateNavLinks(currentHash) {
    document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
      const href = link.getAttribute('href').replace('#', '').split('?')[0] || '/';
      if (href === currentHash) {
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
            <span>👤 ${user?.name || user?.email || 'User'}</span>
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
        <span>Week 4: Authentication & RBAC Active</span>
      </div>
      <h1 class="hero-title">Social Assistant Platform for Parents of Children with Autism Spectrum Disorder</h1>
      <p class="hero-description">
        A dedicated, accessible web platform empowering parents and specialists to guide daily routines,
        observe behavioral patterns, record developmental activities, and consult an AI assistant for supportive care.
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
          <h3>Parents</h3>
          <p>
            Manage child profiles, discover sensory-friendly activities, track daily routines, log behavioral triggers,
            and interact with the AI assistant for gentle de-escalation tips.
          </p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon teal">👩‍🏫</div>
            <span class="badge badge-neutral">Care Team</span>
          </div>
          <h3>Teachers & Specialists</h3>
          <p>
            Securely access authorized child records, review assigned developmental exercises, track progress metrics,
            and synchronize classroom strategies with home observations.
          </p>
        </article>

        <article class="card">
          <div class="card-header">
            <div class="card-icon purple">🤖</div>
            <span class="badge badge-neutral">Assistance</span>
          </div>
          <h3>AI Guidance Assistant</h3>
          <p>
            Context-aware conversational companion providing structured parenting strategies, behavioral suggestions,
            and sensory adaptations with mandatory medical disclaimers.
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
            <div>Django 5.2 backend is online with JWT authentication & 3NF database.</div>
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
 * View: User Login
 */
export function renderLoginView(container) {
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-icon" aria-hidden="true">🔐</div>
          <h1 class="auth-title">Sign In to Platform</h1>
          <p class="auth-subtitle">Access your child profiles, activities, and observations</p>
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
              placeholder="e.g. parent@example.com"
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

          <div style="margin-bottom: var(--space-md);">
            <button type="submit" id="btn-login-submit" class="btn btn-primary btn-block">
              Sign In
            </button>
          </div>
        </form>

        <!-- Quick Demo Credentials Box for Evaluation -->
        <div style="margin-top: var(--space-lg); background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: var(--radius-md); padding: var(--space-sm) var(--space-md);">
          <div style="font-size: 0.8rem; font-weight: 700; color: var(--color-text-muted); margin-bottom: 6px; text-transform: uppercase;">
            💡 Quick Demo Credentials (Click to fill):
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-fill-parent" style="font-size: 0.75rem; padding: 3px 8px;">
              👨‍👧 Parent
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-fill-specialist" style="font-size: 0.75rem; padding: 3px 8px;">
              👩‍🏫 Specialist
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-fill-admin" style="font-size: 0.75rem; padding: 3px 8px;">
              ⚙️ Admin
            </button>
          </div>
        </div>

        <div class="auth-footer">
          Don't have an account yet? <a href="#/register">Create one here</a>
        </div>
      </div>
    </div>
  `;

  // Quick fill demo buttons
  const emailInput = container.querySelector('#login-email');
  const passInput = container.querySelector('#login-password');

  container.querySelector('#btn-fill-parent')?.addEventListener('click', () => {
    emailInput.value = 'sarah.parent@example.com';
    passInput.value = 'ParentPassword123!';
  });
  container.querySelector('#btn-fill-specialist')?.addEventListener('click', () => {
    emailInput.value = 'dr.khalid@example.com';
    passInput.value = 'SpecialistPassword123!';
  });
  container.querySelector('#btn-fill-admin')?.addEventListener('click', () => {
    emailInput.value = 'admin@socialassistant.org';
    passInput.value = 'AdminPassword123!';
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
            Login successful! Redirecting to dashboard...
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
      <div class="auth-card">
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
              placeholder="e.g. Sarah Jenkins"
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
              placeholder="e.g. sarah.jenkins@example.com"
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
            <label for="reg-role" class="form-label">I am registering as a: <span class="required">*</span></label>
            <select id="reg-role" name="role" class="form-select" required>
              <option value="PARENT">Parent / Primary Caregiver</option>
              <option value="SPECIALIST">Teacher / Behavioral Specialist / Therapist</option>
            </select>
            <div class="form-hint">Your role determines authorized tools and privacy boundaries.</div>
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

    // Client-side quick checks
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
 * View: Authenticated Dashboard Placeholder (Week 4 Foundation)
 */
export function renderDashboardView(container) {
  const user = api.getUser();
  const role = api.getRole() || 'USER';

  let roleExplanation = '';
  let roleIcon = '👤';

  if (role === 'PARENT') {
    roleIcon = '👨‍👩‍👧';
    roleExplanation = 'As a Parent, you can manage your children profiles, record daily sensory routines, track behavioral logs, and consult the AI assistant for customized care suggestions.';
  } else if (role === 'SPECIALIST') {
    roleIcon = '👩‍🏫';
    roleExplanation = 'As a Specialist / Educator, you have authorized access to view linked children, monitor their activity assignments, observe behavioral trends, and record clinical observations.';
  } else if (role === 'ADMINISTRATOR') {
    roleIcon = '⚙️';
    roleExplanation = 'As an Administrator, you have platform-wide supervisory privileges to manage users, inspect system health, audit logs, and oversee data integrity.';
  }

  container.innerHTML = `
    <section class="dashboard-hero">
      <div class="dashboard-user-bar">
        <div>
          <span class="role-tag ${role.toLowerCase()}" style="font-size: 0.85rem; padding: 4px 10px;">
            ${roleIcon} Active Role: ${role}
          </span>
          <h1 style="font-size: 2rem; margin-top: 8px; margin-bottom: 4px; color: var(--color-primary);">
            Welcome back, ${user?.name || user?.email}!
          </h1>
          <p style="color: var(--color-text-muted); font-size: 0.95rem; margin-bottom: 0;">
            Account Email: <strong>${user?.email}</strong> • Session Authenticated via JWT
          </p>
        </div>
        <div>
          <button id="btn-dashboard-logout" class="btn btn-outline">
            Sign Out
          </button>
        </div>
      </div>
    </section>

    <!-- Role-Based Permissions Summary -->
    <section class="permission-banner">
      <h2 style="font-size: 1.2rem; margin-bottom: var(--space-xs); display: flex; align-items: center; gap: 8px;">
        <span>🛡️</span> Role-Based Access Scope
      </h2>
      <p style="margin-bottom: 0; color: var(--color-text-muted); line-height: 1.6;">
        ${roleExplanation}
      </p>
    </section>

    <!-- Live JWT Test Utility -->
    <section class="card" style="margin-bottom: var(--space-xl);">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-md); margin-bottom: var(--space-md);">
        <div>
          <h2 style="font-size: 1.25rem; margin-bottom: 2px;">Verify JWT Authorization</h2>
          <p style="font-size: 0.85rem; color: var(--color-text-muted); margin-bottom: 0;">
            Sends request with <code>Authorization: Bearer [JWT]</code> to <code>GET /api/v1/auth/me/</code>
          </p>
        </div>
        <button id="btn-verify-token" class="btn btn-primary btn-sm">
          ⚡ Verify Token
        </button>
      </div>
      <div id="verify-token-result" style="display: none; background: #0f172a; color: #f8fafc; padding: var(--space-md); border-radius: var(--radius-md); font-family: monospace; font-size: 0.82rem; overflow-x: auto;">
        Testing...
      </div>
    </section>

    <!-- Upcoming Roadmap Modules Placeholder -->
    <section aria-labelledby="modules-roadmap-heading">
      <div style="margin-bottom: var(--space-md);">
        <h2 id="modules-roadmap-heading" style="font-size: 1.35rem;">Platform Functional Modules (Upcoming)</h2>
        <p style="color: var(--color-text-muted);">Modules will be integrated step-by-step according to the 16-week academic plan.</p>
      </div>

      <div class="card-grid">
        <article class="card">
          <div class="card-header">
            <span style="font-size: 1.5rem;">👶</span>
            <span class="badge badge-warning">Week 5</span>
          </div>
          <h3>Child Profiles</h3>
          <p>Register children, specify ASD diagnostic levels, and configure sensory triggers.</p>
        </article>

        <article class="card">
          <div class="card-header">
            <span style="font-size: 1.5rem;">🧩</span>
            <span class="badge badge-neutral">Week 6-7</span>
          </div>
          <h3>Activity Library</h3>
          <p>Assign developmental exercises, record completion rates, and track mastery scores.</p>
        </article>

        <article class="card">
          <div class="card-header">
            <span style="font-size: 1.5rem;">📊</span>
            <span class="badge badge-neutral">Week 8</span>
          </div>
          <h3>Behavior Observations</h3>
          <p>Document sensory episodes, stimming patterns, and effective calming interventions.</p>
        </article>

        <article class="card">
          <div class="card-header">
            <span style="font-size: 1.5rem;">🤖</span>
            <span class="badge badge-neutral">Week 9-10</span>
          </div>
          <h3>AI Guidance Assistant</h3>
          <p>Generative AI companion offering structured tips with ethical medical safeguards.</p>
        </article>
      </div>
    </section>
  `;

  // Attach logout handler
  container.querySelector('#btn-dashboard-logout')?.addEventListener('click', async () => {
    await api.logout();
    window.location.hash = '#/login';
  });

  // Attach JWT verification handler
  const verifyBtn = container.querySelector('#btn-verify-token');
  const resultBox = container.querySelector('#verify-token-result');
  if (verifyBtn && resultBox) {
    verifyBtn.addEventListener('click', async () => {
      resultBox.style.display = 'block';
      resultBox.textContent = 'Contacting /api/v1/auth/me/...';
      try {
        const res = await api.getProfile();
        resultBox.textContent = JSON.stringify(res, null, 2);
      } catch (err) {
        resultBox.textContent = JSON.stringify({
          error: err.message,
          status: err.status,
          details: err.details
        }, null, 2);
      }
    });
  }
}

/**
 * View 2: Modules Roadmap View
 */
export function renderModulesView(container) {
  const modules = [
    { num: 1, name: "Project Initialization", status: "Completed (Week 1)", desc: "Project structure, frontend/backend separation, API health check." },
    { num: 2, name: "Database Design & Schema", status: "Completed (Week 2)", desc: "3NF relational models for users, children, activities, and logs." },
    { num: 3, name: "Backend Architecture & API", status: "Completed (Week 3)", desc: "Service abstractions, serializers, REST endpoints, and error envelopes." },
    { num: 4, name: "Authentication & RBAC", status: "Active (Week 4)", desc: "Secure password hashing, JWT auth, and role-based permissions." },
    { num: 5, name: "Parent & Child Profiles", status: "Week 5", desc: "Profile creation, developmental levels, and child management." },
    { num: 6, name: "Activity Library", status: "Week 6", desc: "Curated developmental exercises with categories and objectives." },
    { num: 7, name: "Activity Assignment & Logs", status: "Week 7", desc: "Scheduling, completion logging, scoring, and feedback." },
    { num: 8, name: "Behavior Tracking", status: "Week 8", desc: "Behavioral incidents, intensity scales, and intervention records." },
    { num: 9, name: "AI Assistant Integration", status: "Week 9", desc: "Generative AI conversational guidance with medical disclaimers." },
    { num: 10, name: "AI Safety & Personalization", status: "Week 10", desc: "Context injection, safety guardrails, and audit history." },
    { num: 11, name: "Progress Analytics", status: "Week 11", desc: "Data processing with Pandas/NumPy for trend calculations." },
    { num: 12, name: "Progress Report Generation", status: "Week 12", desc: "Periodic summary reports for parents and care teams." },
    { num: 13, name: "Teacher/Specialist Dashboard", status: "Week 13", desc: "Authorized monitoring portal for linked children." },
    { num: 14, name: "Community & Help Center", status: "Week 14", desc: "Peer support forum, moderation, and FAQ guidance." },
    { num: 15, name: "System Integration & Security", status: "Week 15", desc: "End-to-end testing, validation, and vulnerability checks." },
    { num: 16, name: "Finalization & Presentation", status: "Week 16", desc: "Demo seeding, presentation packaging, and deployment." },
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
              <span class="badge ${m.num <= 4 ? (m.num === 4 ? 'badge-primary' : 'badge-success') : 'badge-neutral'}">
                ${m.num < 4 ? '✅ ' + m.status : (m.num === 4 ? '🔵 ' + m.status : '⏳ ' + m.status)}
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
        <li><strong>Role-Based Access Control:</strong> Strict backend permission enforcement preventing horizontal privilege escalation.</li>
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
