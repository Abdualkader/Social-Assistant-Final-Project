/**
 * Social Assistant Platform - Client-side Router & Views
 * Week 1: Basic routing structure, project intro, and health check monitoring.
 */

import { api } from './api.js';

export const routes = {
  '/': renderHomeView,
  '/modules': renderModulesView,
  '/about': renderAboutView,
};

export class Router {
  constructor(appElement) {
    this.app = appElement;
    this.currentRoute = null;
  }

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute();
  }

  handleRoute() {
    let hash = window.location.hash.slice(1) || '/';
    if (!hash.startsWith('/')) {
      hash = '/' + hash;
    }

    this.currentRoute = hash;
    this.updateNavLinks(hash);

    const renderFunc = routes[hash] || renderNotFoundView;
    this.app.innerHTML = '';
    renderFunc(this.app);
  }

  updateNavLinks(currentHash) {
    document.querySelectorAll('.nav-link').forEach((link) => {
      const href = link.getAttribute('href').replace('#', '') || '/';
      if (href === currentHash) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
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
        <span>Week 1 Initialized</span>
      </div>
      <h1 class="hero-title">Social Assistant Platform for Parents of Children with Autism Spectrum Disorder</h1>
      <p class="hero-description">
        A dedicated, accessible web platform empowering parents and specialists to guide daily routines,
        observe behavioral patterns, record developmental activities, and consult an AI assistant for supportive care.
      </p>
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
            <span class="badge badge-neutral">Primary User</span>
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

  // Trigger initial check
  performHealthCheck();
}

/**
 * Performs GET /api/health/ and updates the UI badge and details panel
 */
export async function performHealthCheck() {
  const badge = document.getElementById('health-badge');
  const statusText = document.getElementById('health-status-text');
  const detailsContainer = document.getElementById('health-details-container');
  const alertBox = document.getElementById('health-alert-box');
  const rawOutput = document.getElementById('health-raw-output');
  const recheckBtn = document.getElementById('btn-recheck-health');

  if (!badge) return;

  // Set loading state
  badge.className = 'badge badge-warning';
  badge.innerHTML = '<span class="status-dot loading"></span><span>Connecting...</span>';
  if (recheckBtn) recheckBtn.disabled = true;

  const result = await api.checkHealth();

  if (recheckBtn) recheckBtn.disabled = false;
  if (detailsContainer) detailsContainer.style.display = 'block';

  if (result.success && result.data && result.data.status === 'ok') {
    badge.className = 'badge badge-success';
    badge.innerHTML = '<span class="status-dot active"></span><span>Connected (Status: OK)</span>';

    if (alertBox) {
      alertBox.innerHTML = `
        <div class="alert alert-success">
          <div>
            <strong>Backend API is healthy and operational!</strong>
            <div>Response time: <strong>${result.responseTimeMs} ms</strong> • Status: <strong>${result.statusCode} OK</strong></div>
          </div>
        </div>
      `;
    }

    if (rawOutput) {
      rawOutput.textContent = JSON.stringify(result.data, null, 2);
    }
  } else {
    badge.className = 'badge badge-danger';
    badge.innerHTML = '<span class="status-dot inactive"></span><span>Backend Disconnected</span>';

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
 * View 2: Modules Roadmap View
 */
export function renderModulesView(container) {
  const modules = [
    { num: 1, name: "Project Initialization", status: "Active (Week 1)", desc: "Project structure, frontend/backend separation, API health check." },
    { num: 2, name: "Database Design & Schema", status: "Week 2", desc: "3NF relational models for users, children, activities, and logs." },
    { num: 3, name: "Backend Architecture & API", status: "Week 3", desc: "Service abstractions, core serializers, and REST endpoints." },
    { num: 4, name: "Authentication & RBAC", status: "Week 4", desc: "Secure password hashing, JWT/session auth, role permissions." },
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
              <span class="badge ${m.num === 1 ? 'badge-success' : 'badge-neutral'}">
                ${m.num === 1 ? '🟢 ' + m.status : '⏳ ' + m.status}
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

      <h3 style="margin-top: var(--space-lg);">Development Rules Followed</h3>
      <ul style="padding-left: 1.5rem; color: var(--color-text-muted); line-height: 1.8;">
        <li><strong>Rule 1 (Work Incrementally):</strong> Only Week 1 requirements implemented at this stage.</li>
        <li><strong>Rule 2 (No Fake Completion):</strong> Real, functional API health-check communication with live status.</li>
        <li><strong>Rule 3 (Avoid Over-engineering):</strong> Lightweight, maintainable, student-friendly code structure.</li>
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
