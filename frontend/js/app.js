/**
 * Social Assistant Platform - Main Application Bootstrap
 * Bilingual (Arabic RTL / English LTR) initialization, mobile menu drawer, and routing.
 */

import { Router } from './router.js?v=20261211_v10';
import { i18n, t } from './i18n.js?v=20261211_v10';

document.addEventListener('DOMContentLoaded', () => {
  const appContainer = document.getElementById('app');

  if (!appContainer) {
    console.error('Fatal: #app container not found in DOM.');
    return;
  }

  i18n.init();

  const toggleBtn = document.getElementById('btn-toggle-language');
  const langLabel = document.getElementById('lang-current-label');
  const mobileMenuBtn = document.getElementById('btn-mobile-menu');
  const mainNav = document.getElementById('main-navigation');

  const updateToggleLabel = (lang) => {
    if (langLabel) {
      langLabel.textContent = lang === 'ar' ? 'English' : 'العربية';
    }
    if (mobileMenuBtn) {
      mobileMenuBtn.setAttribute('aria-label', t('nav.toggle_menu'));
    }
  };

  updateToggleLabel(i18n.getLanguage());

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const nextLang = i18n.toggleLanguage();
      updateToggleLabel(nextLang);
    });
  }

  const closeMobileMenu = () => {
    if (mainNav) mainNav.classList.remove('is-open');
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
  };

  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    mainNav.addEventListener('click', (e) => {
      if (e.target.closest('.nav-link')) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileMenu();
    });
  }

  const router = new Router(appContainer);
  router.init();

  window.addEventListener('hashchange', closeMobileMenu);

  window.addEventListener('i18n:change', (e) => {
    updateToggleLabel(e.detail.lang);
    router.handleRoute();
  });
});
