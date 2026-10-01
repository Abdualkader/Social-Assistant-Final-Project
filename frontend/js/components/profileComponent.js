/**
 * Reusable Parent Profile Component
 * Week 5: Parent & Child Profile Module
 * Handles viewing and editing editable profile fields with validation and security protection.
 */

import { api } from '../api.js';

export function renderProfileComponent(container, { user, onProfileUpdated }) {
  let isEditing = false;

  function render() {
    container.innerHTML = `
      <div class="profile-card">
        <div class="profile-header-strip">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div class="profile-avatar-large" aria-hidden="true">
              ${user.first_name ? user.first_name[0].toUpperCase() : '👤'}
            </div>
            <div>
              <h2 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 2px;">
                ${user.name || (user.first_name + ' ' + (user.last_name || '')).trim() || user.email}
              </h2>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="role-tag parent" style="font-size: 0.75rem; padding: 2px 8px;">
                  🛡️ ${user.role_display || user.role}
                </span>
                <span style="font-size: 0.85rem; color: #64748b;">
                  Member since ${formatDate(user.created_at)}
                </span>
              </div>
            </div>
          </div>
          <div>
            ${!isEditing ? `
              <button id="btn-toggle-edit-profile" class="btn btn-outline btn-sm">
                ✏️ Edit Profile
              </button>
            ` : `
              <button id="btn-cancel-edit-profile" class="btn btn-outline btn-sm">
                ✕ Cancel
              </button>
            `}
          </div>
        </div>

        <div id="profile-alert-box"></div>

        ${!isEditing ? renderViewMode() : renderEditMode()}
      </div>
    `;

    attachListeners();
  }

  function renderViewMode() {
    const meta = user.profile_metadata || {};
    return `
      <div class="profile-fields-grid">
        <div class="profile-field-box">
          <div class="profile-field-title">Full Name</div>
          <div class="profile-field-content">${user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Not specified'}</div>
        </div>

        <div class="profile-field-box">
          <div class="profile-field-title">Email Address</div>
          <div class="profile-field-content">${user.email}</div>
        </div>

        <div class="profile-field-box">
          <div class="profile-field-title">Phone Number</div>
          <div class="profile-field-content">${user.phone_number || 'Not provided'}</div>
        </div>

        <div class="profile-field-box">
          <div class="profile-field-title">Account Role (Protected)</div>
          <div class="profile-field-content" style="color: var(--color-primary);">
            🔒 ${user.role_display || user.role}
          </div>
        </div>

        <div class="profile-field-box">
          <div class="profile-field-title">User ID (Protected)</div>
          <div class="profile-field-content" style="color: #64748b;">
            🔒 #${user.id}
          </div>
        </div>

        <div class="profile-field-box">
          <div class="profile-field-title">Preferred Language</div>
          <div class="profile-field-content">
            ${meta.preferred_language === 'ar' ? 'العربية (Arabic)' : 'English'}
          </div>
        </div>
      </div>

      ${meta.support_group || meta.bio ? `
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 1.5rem;">
          <div class="profile-field-title">Parent Support Group / Notes</div>
          <div style="font-size: 0.92rem; color: #334155; margin-top: 4px;">
            ${meta.support_group || meta.bio}
          </div>
        </div>
      ` : ''}

      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px 16px; font-size: 0.85rem; color: #166534; display: flex; align-items: center; gap: 8px;">
        <span>🛡️</span>
        <span>Security policy: System authorization roles, user identifiers, and authentication credentials are strictly protected against modification.</span>
      </div>
    `;
  }

  function renderEditMode() {
    const meta = user.profile_metadata || {};
    return `
      <form id="profile-edit-form">
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
          <div class="form-group">
            <label for="edit-full-name" class="form-label">Full Name <span class="required">*</span></label>
            <input
              type="text"
              id="edit-full-name"
              name="name"
              class="form-input"
              value="${user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim()}"
              placeholder="e.g. Sarah Al-Mansoor"
              required
            >
            <div id="err-full-name" class="form-error"></div>
          </div>

          <div class="form-group">
            <label for="edit-email" class="form-label">Email Address <span class="required">*</span></label>
            <input
              type="email"
              id="edit-email"
              name="email"
              class="form-input"
              value="${user.email}"
              placeholder="e.g. sarah@example.com"
              required
            >
            <div id="err-email" class="form-error"></div>
          </div>

          <div class="form-group">
            <label for="edit-phone" class="form-label">Phone Number (Optional)</label>
            <input
              type="tel"
              id="edit-phone"
              name="phone_number"
              class="form-input"
              value="${user.phone_number || ''}"
              placeholder="e.g. +966 50 123 4567"
            >
            <div id="err-phone" class="form-error"></div>
          </div>

          <div class="form-group">
            <label for="edit-lang" class="form-label">Preferred Communication Language</label>
            <select id="edit-lang" name="preferred_language" class="form-select">
              <option value="en" ${meta.preferred_language !== 'ar' ? 'selected' : ''}>English</option>
              <option value="ar" ${meta.preferred_language === 'ar' ? 'selected' : ''}>العربية (Arabic)</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 1.5rem;">
          <label for="edit-bio" class="form-label">Support Group / Parenting Bio (Optional)</label>
          <textarea
            id="edit-bio"
            name="bio"
            class="form-input"
            rows="3"
            placeholder="e.g. Member of Riyadh ASD Family Circle, focused on sensory integration therapy."
          >${meta.support_group || meta.bio || ''}</textarea>
        </div>

        <div style="background-color: #f1f5f9; border-radius: 10px; padding: 10px 14px; font-size: 0.8rem; color: #475569; margin-bottom: 1.5rem;">
          🔒 <strong>Note:</strong> Your User ID (<code>#${user.id}</code>) and System Role (<code>${user.role}</code>) cannot be modified.
        </div>

        <div style="display: flex; gap: 10px; justify-content: flex-end;">
          <button type="button" id="btn-cancel-edit-form" class="btn btn-outline">
            Cancel
          </button>
          <button type="submit" id="btn-save-profile" class="btn btn-primary">
            Save Profile Changes
          </button>
        </div>
      </form>
    `;
  }

  function attachListeners() {
    const toggleBtn = container.querySelector('#btn-toggle-edit-profile');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isEditing = true;
        render();
      });
    }

    const cancelBtn = container.querySelector('#btn-cancel-edit-profile') || container.querySelector('#btn-cancel-edit-form');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        isEditing = false;
        render();
      });
    }

    const form = container.querySelector('#profile-edit-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const alertBox = container.querySelector('#profile-alert-box');
        const submitBtn = container.querySelector('#btn-save-profile');
        alertBox.innerHTML = '';

        const name = container.querySelector('#edit-full-name').value.trim();
        const email = container.querySelector('#edit-email').value.trim();
        const phoneNumber = container.querySelector('#edit-phone').value.trim();
        const lang = container.querySelector('#edit-lang').value;
        const bio = container.querySelector('#edit-bio').value.trim();

        // Validation
        if (!name || name.length < 2) {
          alertBox.innerHTML = `<div class="alert alert-danger">Full name must be at least 2 characters long.</div>`;
          return;
        }

        if (!email || !email.includes('@')) {
          alertBox.innerHTML = `<div class="alert alert-danger">Please provide a valid email address.</div>`;
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving changes...';

        try {
          const payload = {
            name,
            email,
            phone_number: phoneNumber,
            profile_metadata: {
              preferred_language: lang,
              support_group: bio,
              bio: bio,
            }
          };

          const res = await api.updateProfile(payload);
          if (res.success) {
            user = res.data?.user || res.data || user;
            isEditing = false;
            render();

            const newAlertBox = container.querySelector('#profile-alert-box');
            if (newAlertBox) {
              newAlertBox.innerHTML = `
                <div class="alert alert-success" style="margin-bottom: 1.5rem;">
                  Profile updated successfully!
                </div>
              `;
            }

            if (onProfileUpdated) {
              onProfileUpdated(user);
            }
          }
        } catch (err) {
          let errorMsg = err.message || 'Failed to update profile.';
          if (err.details && typeof err.details === 'object') {
            const list = Object.entries(err.details)
              .map(([k, v]) => `<li><strong>${k}:</strong> ${Array.isArray(v) ? v.join(', ') : v}</li>`)
              .join('');
            errorMsg = `<ul style="margin: 0; padding-left: 1rem;">${list}</ul>`;
          }
          alertBox.innerHTML = `<div class="alert alert-danger" style="margin-bottom: 1.5rem;">${errorMsg}</div>`;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Save Profile Changes';
        }
      });
    }
  }

  render();
}

function formatDate(dateStr) {
  if (!dateStr) return 'Recently';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}
