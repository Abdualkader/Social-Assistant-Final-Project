/**
 * Social Assistant Platform - Main Application Bootstrap
 * Week 1: Frontend Initialization
 */

import { Router } from './router.js';

document.addEventListener('DOMContentLoaded', () => {
  const appContainer = document.getElementById('app');
  
  if (!appContainer) {
    console.error('Fatal: #app container not found in DOM.');
    return;
  }

  // Initialize client-side router
  const router = new Router(appContainer);
  router.init();

  console.log('Social Assistant Platform frontend initialized successfully.');
});
