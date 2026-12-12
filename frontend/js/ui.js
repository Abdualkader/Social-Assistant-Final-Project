/**
 * Shared UI Utilities (Toast notifications, XSS escaping, Modal keyboard/scroll accessibility)
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function showToast(message, type = 'info', durationMs = 3500) {
  const container = document.getElementById('toast-container');
  if (!container || !message) return;

  const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️';
  const toast = document.createElement('div');
  toast.className = `toast-item ${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span aria-hidden="true">${icon}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, durationMs);
}

/**
 * Attaches Escape-key dismissal, backdrop click dismissal, and body scroll lock to a modal root/overlay.
 */
export function attachModalDismiss(backdropEl, onClose, closeButtons = []) {
  document.body.classList.add('modal-open');
  let closed = false;

  const cleanupAndClose = () => {
    if (closed) return;
    closed = true;
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKeyDown);
    if (typeof onClose === 'function') onClose();
    if (backdropEl && backdropEl.isConnected) backdropEl.remove();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      cleanupAndClose();
    }
  };

  document.addEventListener('keydown', onKeyDown);

  if (backdropEl) {
    backdropEl.addEventListener('click', (e) => {
      if (e.target === backdropEl) cleanupAndClose();
    });
  }

  closeButtons.forEach((btn) => {
    if (btn) btn.addEventListener('click', cleanupAndClose);
  });

  return cleanupAndClose;
}
