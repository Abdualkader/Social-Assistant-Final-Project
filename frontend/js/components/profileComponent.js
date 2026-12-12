/**
 * Profile Component — Account & Caregiver Preferences
 * Full bilingual AR/EN support with clean sensory-friendly card layout
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function renderProfileComponent(container, { user, onProfileUpdated }) {
  let currentUser = { ...(user || {}) };
  let isEditing = false;

  const render = () => {
    const meta = currentUser.profile_metadata || {};
    const fullName =
      currentUser.name ||
      `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim() ||
      tr('dash_user_fallback', 'مستخدم', 'User');
    const initials = fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase() || 'U';
    const roleLabel =
      currentUser.role === 'SPECIALIST'
        ? tr('role_specialist', 'أخصائي', 'Specialist')
        : tr('role_parent', 'ولي أمر', 'Parent');
    const langCode = meta.preferred_language || i18n.getLang();
    const langLabel = langCode === 'ar' ? 'العربية (Arabic)' : 'English (الإنجليزية)';
    const joinedDate = currentUser.created_at
      ? i18n.formatDate(currentUser.created_at, { year: 'numeric', month: 'short', day: 'numeric' })
      : tr('prof_recently', 'مؤخراً', 'Recently');
    const notSet = tr('prof_not_provided', 'غير محدد', 'Not provided');

    container.innerHTML = `
      <div class="profile-container">
        <div class="profile-header-card">
          <div class="profile-avatar-circle" aria-hidden="true">${escapeHtml(initials)}</div>
          <div class="profile-header-info">
            <h2>${escapeHtml(fullName)}</h2>
            <p class="profile-email">${escapeHtml(currentUser.email || '')}</p>
            <div class="profile-badges">
              <span class="badge badge-primary">${escapeHtml(roleLabel)}</span>
              <span class="badge badge-neutral">${escapeHtml(tr('prof_joined', 'انضم:', 'Joined:'))} ${escapeHtml(joinedDate)}</span>
            </div>
          </div>
          <div class="profile-header-actions">
            ${
              !isEditing
                ? `<button class="btn btn-primary" id="btn-edit-profile" type="button">✏️ ${escapeHtml(tr('prof_edit_btn', 'تعديل الملف الشخصي', 'Edit Profile'))}</button>`
                : ''
            }
          </div>
        </div>

        <div id="profile-alert-area" aria-live="polite"></div>

        ${
          isEditing
            ? `
          <form id="profile-edit-form" class="profile-card form-card" novalidate>
            <h3>${escapeHtml(tr('prof_update_title', 'تحديث المعلومات الشخصية', 'Update Personal Information'))}</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="prof-name">${escapeHtml(tr('prof_full_name', 'الاسم الكامل', 'Full Name'))} *</label>
                <input type="text" id="prof-name" required value="${escapeHtml(currentUser.name || fullName)}" autocomplete="name" />
              </div>
              <div class="form-group">
                <label for="prof-email">${escapeHtml(tr('prof_email', 'البريد الإلكتروني', 'Email Address'))} *</label>
                <input type="email" id="prof-email" required value="${escapeHtml(currentUser.email || '')}" dir="ltr" autocomplete="email" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="prof-phone">${escapeHtml(tr('prof_phone', 'رقم الهاتف', 'Phone Number'))}</label>
                <input type="tel" id="prof-phone" value="${escapeHtml(currentUser.phone_number || '')}" placeholder="+966 5x xxx xxxx" dir="ltr" />
              </div>
              <div class="form-group">
                <label for="prof-lang">${escapeHtml(tr('prof_pref_lang', 'اللغة المفضلة', 'Preferred Language'))}</label>
                <select id="prof-lang">
                  <option value="ar" ${langCode === 'ar' ? 'selected' : ''}>العربية (Arabic)</option>
                  <option value="en" ${langCode === 'en' ? 'selected' : ''}>English (الإنجليزية)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="prof-support">${escapeHtml(tr('prof_support_group', 'مجموعة الدعم / المركز', 'Support Group / Center'))}</label>
              <input type="text" id="prof-support" value="${escapeHtml(meta.support_group || '')}" placeholder="${escapeHtml(tr('prof_support_placeholder', 'مثال: مركز رعاية التوحد بالرياض', 'e.g. Riyadh Autism Care Network'))}" />
            </div>

            <div class="form-group">
              <label for="prof-bio">${escapeHtml(tr('prof_bio', 'نبذة وملاحظات الرعاية', 'Short Bio / Care Notes'))}</label>
              <textarea id="prof-bio" rows="3" placeholder="${escapeHtml(tr('prof_bio_placeholder', 'شارك أهداف الرعاية أو الأسلوب المفضل للتواصل...', 'Share brief notes on care goals or communication preferences...'))}">${escapeHtml(meta.bio || '')}</textarea>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" id="btn-cancel-edit">${escapeHtml(t('cancel'))}</button>
              <button type="submit" class="btn btn-primary" id="btn-save-profile">💾 ${escapeHtml(tr('prof_save_btn', 'حفظ التغييرات', 'Save Changes'))}</button>
            </div>
          </form>
        `
            : `
          <div class="profile-grid">
            <div class="profile-card">
              <h3>${escapeHtml(tr('prof_contact_title', 'معلومات التواصل والحساب', 'Contact & Account Details'))}</h3>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_full_name', 'الاسم الكامل', 'Full Name'))}</span>
                <span class="detail-value">${escapeHtml(fullName)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_email', 'البريد الإلكتروني', 'Email Address'))}</span>
                <span class="detail-value" dir="ltr">${escapeHtml(currentUser.email || notSet)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_phone', 'رقم الهاتف', 'Phone Number'))}</span>
                <span class="detail-value" dir="ltr">${escapeHtml(currentUser.phone_number || notSet)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_role', 'الدور في المنصة', 'Platform Role'))}</span>
                <span class="detail-value">${escapeHtml(roleLabel)}</span>
              </div>
            </div>

            <div class="profile-card">
              <h3>${escapeHtml(tr('prof_care_prefs_title', 'ملف الرعاية والتفضيلات', 'Caregiver Profile & Preferences'))}</h3>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_pref_lang', 'اللغة المفضلة', 'Preferred Language'))}</span>
                <span class="detail-value">${escapeHtml(langLabel)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">${escapeHtml(tr('prof_support_group', 'مجموعة الدعم / المركز', 'Support Group / Center'))}</span>
                <span class="detail-value">${escapeHtml(meta.support_group || notSet)}</span>
              </div>
              <div class="detail-row detail-bio">
                <span class="detail-label">${escapeHtml(tr('prof_bio', 'نبذة وملاحظات الرعاية', 'Short Bio / Care Notes'))}</span>
                <p class="detail-value-text">${escapeHtml(meta.bio || tr('prof_no_bio', 'لا توجد نبذة مضافة بعد.', 'No bio provided yet.'))}</p>
              </div>
            </div>
          </div>
        `
        }
      </div>
    `;

    attachListeners();
  };

  const attachListeners = () => {
    const editBtn = container.querySelector('#btn-edit-profile');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        isEditing = true;
        render();
      });
    }

    const cancelBtn = container.querySelector('#btn-cancel-edit');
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
        const saveBtn = container.querySelector('#btn-save-profile');
        const alertArea = container.querySelector('#profile-alert-area');

        const nameInput = container.querySelector('#prof-name').value.trim();
        const emailInput = container.querySelector('#prof-email').value.trim();
        if (!nameInput || !emailInput) {
          alertArea.innerHTML = `<div class="alert alert-error">${escapeHtml(tr('prof_err_required', 'الاسم والبريد الإلكتروني مطلوبان.', 'Name and email are required.'))}</div>`;
          return;
        }

        const origText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span class="spinner-inline" aria-hidden="true"></span> ${escapeHtml(tr('saving', 'جارٍ الحفظ...', 'Saving...'))}`;

        const nextLang = container.querySelector('#prof-lang').value;
        const payload = {
          name: nameInput,
          email: emailInput,
          phone_number: container.querySelector('#prof-phone').value.trim(),
          profile_metadata: {
            preferred_language: nextLang,
            support_group: container.querySelector('#prof-support').value.trim(),
            bio: container.querySelector('#prof-bio').value.trim(),
          },
        };

        const res = await api.updateProfile(payload);
        saveBtn.disabled = false;
        saveBtn.innerHTML = origText;

        if (res.success) {
          currentUser = res.data?.user || res.data || { ...currentUser, ...payload };
          isEditing = false;
          if (onProfileUpdated) {
            onProfileUpdated(currentUser);
          }
          if (nextLang && nextLang !== i18n.getLang()) {
            i18n.setLang(nextLang);
          }
          showToast(tr('prof_updated_ok', 'تم تحديث الملف الشخصي بنجاح.', 'Profile updated successfully!'), 'success');
          render();
        } else {
          const msg = res.error?.message || tr('prof_updated_err', 'تعذر تحديث الملف الشخصي.', 'Failed to update profile.');
          alertArea.innerHTML = `<div class="alert alert-error"><strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(msg)}</div>`;
        }
      });
    }
  };

  render();
}
