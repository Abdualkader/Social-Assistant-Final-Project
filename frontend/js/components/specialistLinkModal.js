/**
 * Specialist Link & Authorization Modal for Parents
 * Centered white .modal-overlay / .modal-card with full bilingual AR/EN copy.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast, attachModalDismiss } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export async function openSpecialistLinkModal({ child, onUpdated }) {
  const modalId = 'specialist-link-modal';
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const isAr = i18n.getLang() === 'ar';
  const overlay = document.createElement('div');
  overlay.id = modalId;
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'link-modal-title');

  overlay.innerHTML = `
    <div class="modal-card" style="max-width: 650px;">
      <div class="modal-header">
        <h2 id="link-modal-title" class="modal-title">
          <span aria-hidden="true">🩺</span>
          ${escapeHtml(isAr ? `فريق الرعاية والمختصون لـ ${child.name}` : `Care Team & Specialists for ${child.name}`)}
        </h2>
        <button type="button" class="modal-close-btn" id="btn-close-link-modal" aria-label="${escapeHtml(t('close'))}">&times;</button>
      </div>

      <div class="modal-body">
        <div id="link-alert-container" aria-live="polite"></div>

        <section style="margin-bottom: 1.35rem;">
          <h3 style="font-size: 1rem; font-weight: 700; margin-bottom: 0.55rem;">
            ${escapeHtml(tr('spec_current_links', 'الأخصائيون المرتبطون حالياً', 'Currently Linked Specialists'))}
          </h3>
          <div id="current-links-container">
            <div class="loading-placeholder" style="padding: 1rem;">
              <span class="spinner-inline" aria-hidden="true"></span>
              <span>${escapeHtml(tr('loading', 'جارٍ التحميل...', 'Loading...'))}</span>
            </div>
          </div>
        </section>

        <section style="border-top: 1px solid var(--border); padding-top: 1.15rem;">
          <h3 style="font-size: 1rem; font-weight: 700; margin-bottom: 0.35rem;">
            ${escapeHtml(tr('spec_auth_new', 'تفويض أخصائي معتمد جديد', 'Authorize New Specialist'))}
          </h3>
          <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 0.85rem;">
            ${escapeHtml(
              isAr
                ? `اختر طبيباً أو معالجاً معتمداً لمنحه صلاحية الاطلاع والمتابعة لملف ${child.name}.`
                : `Select a verified clinician or therapist to grant observation access to ${child.name}'s progress.`
            )}
          </p>
          <div id="available-specialists-container">
            <div class="loading-placeholder" style="padding: 1rem;">
              <span class="spinner-inline" aria-hidden="true"></span>
              <span>${escapeHtml(tr('loading', 'جارٍ التحميل...', 'Loading...'))}</span>
            </div>
          </div>
        </section>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="btn-close-modal-bottom">${escapeHtml(t('close'))}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  const dismiss = attachModalDismiss(overlay);

  overlay.querySelector('#btn-close-link-modal').addEventListener('click', dismiss);
  overlay.querySelector('#btn-close-modal-bottom').addEventListener('click', dismiss);

  await loadLinksAndDirectory();

  async function loadLinksAndDirectory() {
    const alertBox = overlay.querySelector('#link-alert-container');
    const linksContainer = overlay.querySelector('#current-links-container');
    const dirContainer = overlay.querySelector('#available-specialists-container');
    alertBox.innerHTML = '';

    try {
      const [assignmentsRes, dirRes] = await Promise.all([
        api.getSpecialistAssignments(),
        api.getSpecialistsDirectory(),
      ]);

      const childAssignments =
        assignmentsRes.success && Array.isArray(assignmentsRes.data)
          ? assignmentsRes.data.filter((a) => Number(a.child) === Number(child.id))
          : [];

      const specialists = dirRes.success && Array.isArray(dirRes.data) ? dirRes.data : [];

      if (childAssignments.length === 0) {
        linksContainer.innerHTML = `
          <div style="background: var(--surface-muted); border: 1px dashed var(--border); border-radius: var(--radius-md); padding: 0.9rem 1rem; text-align: center; color: var(--text-muted); font-size: 0.86rem;">
            ${escapeHtml(
              isAr
                ? `لا يوجد أخصائيون مرتبطون بملف ${child.name} حالياً.`
                : `No specialists currently authorized for ${child.name}.`
            )}
          </div>
        `;
      } else {
        linksContainer.innerHTML = `
          <div style="display: flex; flex-direction: column; gap: 0.65rem;">
            ${childAssignments
              .map(
                (a) => `
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; background: var(--secondary-soft); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.8rem 1rem;">
                <div>
                  <div style="font-weight: 700; color: var(--text-heading); font-size: 0.95rem;">${escapeHtml(a.specialist_name || '')}</div>
                  <div style="font-size: 0.82rem; color: var(--secondary-hover);" dir="ltr">
                    ${escapeHtml(a.specialist_clinic || '')} • ${escapeHtml(a.specialist_email || '')}
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  ${
                    a.is_approved
                      ? `<span class="badge badge-success">${escapeHtml(tr('spec_authorized_badge', 'مفوض', 'Authorized'))}</span>`
                      : `<button type="button" class="btn btn-primary btn-sm btn-approve-assign" data-assign-id="${a.id}">${escapeHtml(tr('spec_approve_btn', 'اعتماد الربط', 'Approve Link'))}</button>`
                  }
                  <button type="button" class="btn btn-danger-outline btn-sm btn-revoke-assign" data-assign-id="${a.id}">
                    ${escapeHtml(tr('spec_revoke_btn', 'إلغاء التفويض', 'Revoke'))}
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `;

        linksContainer.querySelectorAll('.btn-approve-assign').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const assignId = Number(btn.getAttribute('data-assign-id'));
            btn.disabled = true;
            try {
              await api.approveSpecialistAssignment(assignId, true);
              showToast(tr('spec_approved_ok', 'تم اعتماد تفويض الأخصائي.', 'Specialist link approved.'), 'success');
              await loadLinksAndDirectory();
              if (onUpdated) onUpdated();
            } catch (err) {
              alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
              btn.disabled = false;
            }
          });
        });

        linksContainer.querySelectorAll('.btn-revoke-assign').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!btn.dataset.confirmed) {
              btn.dataset.confirmed = 'true';
              btn.classList.remove('btn-danger-outline');
              btn.classList.add('btn-danger');
              btn.textContent = tr('spec_confirm_revoke', 'تأكيد الإلغاء', 'Confirm Revoke');
              return;
            }
            const assignId = Number(btn.getAttribute('data-assign-id'));
            btn.disabled = true;
            try {
              await api.deleteSpecialistAssignment(assignId);
              showToast(tr('spec_revoked_ok', 'تم إلغاء تفويض الأخصائي.', 'Specialist access revoked.'), 'success');
              await loadLinksAndDirectory();
              if (onUpdated) onUpdated();
            } catch (err) {
              alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
              btn.disabled = false;
            }
          });
        });
      }

      const linkedSpecialistIds = childAssignments.map((a) => Number(a.specialist));
      const unlinkedSpecialists = specialists.filter((s) => !linkedSpecialistIds.includes(Number(s.id)));

      if (unlinkedSpecialists.length === 0) {
        dirContainer.innerHTML = `
          <div style="color: var(--text-muted); font-size: 0.86rem; padding: 0.5rem;">
            ${escapeHtml(
              isAr
                ? `جميع الأخصائيين المتاحين مرتبطون بالفعل بملف ${child.name}.`
                : `All available specialists are already linked to ${child.name}.`
            )}
          </div>
        `;
      } else {
        dirContainer.innerHTML = `
          <div style="display: flex; flex-direction: column; gap: 0.65rem;">
            ${unlinkedSpecialists
              .map(
                (s) => `
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.8rem 1rem;">
                <div>
                  <div style="font-weight: 700; color: var(--text-heading); font-size: 0.95rem;">${escapeHtml(s.full_name)}</div>
                  <div style="font-size: 0.82rem; color: var(--text-muted);">${escapeHtml(s.role_title || '')} • ${escapeHtml(s.clinic || '')}</div>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(s.specialization || '')}</div>
                </div>
                <button type="button" class="btn btn-outline btn-sm btn-link-specialist" data-spec-id="${s.id}">
                  + ${escapeHtml(tr('spec_grant_btn', 'منح الصلاحية', 'Grant Access'))}
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        `;

        dirContainer.querySelectorAll('.btn-link-specialist').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const specId = Number(btn.getAttribute('data-spec-id'));
            const origText = btn.textContent;
            btn.disabled = true;
            btn.textContent = tr('spec_granting', 'جارٍ الربط...', 'Granting...');
            try {
              await api.createSpecialistAssignment({
                child_id: child.id,
                specialist_id: specId,
              });
              showToast(tr('spec_granted_ok', 'تم منح صلاحية المتابعة للأخصائي بنجاح.', 'Specialist access granted!'), 'success');
              await loadLinksAndDirectory();
              if (onUpdated) onUpdated();
            } catch (err) {
              alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
              btn.disabled = false;
              btn.textContent = origText;
            }
          });
        });
      }
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message || tr('spec_load_err', 'تعذر تحميل قائمة الأخصائيين.', 'Failed to load specialists.'))}</div>`;
    }
  }
}
