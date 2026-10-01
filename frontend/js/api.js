/**
 * Social Assistant Platform - API Service
 * Handles all communication between frontend and backend.
 * Provides JWT token lifecycle management, authentication helpers, and error handling.
 */

const DEFAULT_API_BASE = 'http://127.0.0.1:8000/api';

export class ApiService {
  constructor(baseUrl = DEFAULT_API_BASE) {
    this.baseUrl = baseUrl;
    this.tokenKey = 'social_assistant_token';
    this.userKey = 'social_assistant_user';
  }

  // ---------------------------------------------------------------------------
  // Token & Authentication State Storage
  // ---------------------------------------------------------------------------
  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  getUser() {
    try {
      const raw = localStorage.getItem(this.userKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setAuth(token, user) {
    if (token) localStorage.setItem(this.tokenKey, token);
    if (user) localStorage.setItem(this.userKey, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('auth:state-change', { detail: { isAuthenticated: true, user } }));
  }

  clearAuth() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    window.dispatchEvent(new CustomEvent('auth:state-change', { detail: { isAuthenticated: false, user: null } }));
  }

  isAuthenticated() {
    return Boolean(this.getToken());
  }

  getRole() {
    const user = this.getUser();
    return user ? user.role : null;
  }

  // ---------------------------------------------------------------------------
  // Core HTTP Request Wrapper
  // ---------------------------------------------------------------------------
  async request(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(options.headers || {})
    };

    // Attach Bearer token if available
    const token = this.getToken();
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // Handle 401 Unauthorized globally
      if (response.status === 401) {
        if (this.isAuthenticated()) {
          this.clearAuth();
          // Redirect to login if on a protected route
          if (!window.location.hash.includes('/login') && !window.location.hash.includes('/register')) {
            window.location.hash = '#/login?session=expired';
          }
        }
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMsg = data?.error?.message || `Request failed with status ${response.status}`;
        const errorDetails = data?.error?.details || null;
        const err = new Error(errorMsg);
        err.status = response.status;
        err.details = errorDetails;
        err.code = data?.error?.code || 'UNKNOWN_ERROR';
        throw err;
      }

      return data;
    } catch (error) {
      if (!error.status) {
        // Network or connection failure
        const connErr = new Error('Unable to connect to the backend server. Please verify backend is running on 127.0.0.1:8000.');
        connErr.status = 0;
        connErr.code = 'NETWORK_ERROR';
        throw connErr;
      }
      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // Authentication API Endpoints (Week 4)
  // ---------------------------------------------------------------------------
  async register(registrationData) {
    const res = await this.request('/v1/auth/register/', {
      method: 'POST',
      body: JSON.stringify(registrationData),
    });
    if (res.success && res.data?.token) {
      this.setAuth(res.data.token, res.data.user);
    }
    return res;
  }

  async login(email, password) {
    const res = await this.request('/v1/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.success && res.data?.token) {
      this.setAuth(res.data.token, res.data.user);
    }
    return res;
  }

  async getProfile() {
    return this.request('/v1/profile/', { method: 'GET' });
  }

  async updateProfile(profileData) {
    const res = await this.request('/v1/profile/', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    if (res.success && res.data?.token) {
      this.setAuth(res.data.token, res.data.user);
    } else if (res.success && res.data?.email) {
      // If data is the user object directly
      const token = this.getToken();
      this.setAuth(token, res.data);
    }
    return res;
  }

  // ---------------------------------------------------------------------------
  // Child Profile & Management API Endpoints (Week 5)
  // ---------------------------------------------------------------------------
  async getChildren(parentId = null) {
    let endpoint = '/v1/children/';
    if (parentId) {
      endpoint += `?parent_id=${encodeURIComponent(parentId)}`;
    }
    return this.request(endpoint, { method: 'GET' });
  }

  async getChild(childId) {
    return this.request(`/v1/children/${childId}/`, { method: 'GET' });
  }

  async createChild(childData) {
    return this.request('/v1/children/', {
      method: 'POST',
      body: JSON.stringify(childData),
    });
  }

  async updateChild(childId, childData) {
    return this.request(`/v1/children/${childId}/`, {
      method: 'PUT',
      body: JSON.stringify(childData),
    });
  }

  async deleteChild(childId) {
    return this.request(`/v1/children/${childId}/`, {
      method: 'DELETE',
    });
  }

  async logout() {
    try {
      if (this.isAuthenticated()) {
        await this.request('/v1/auth/logout/', { method: 'POST' }).catch(() => {});
      }
    } finally {
      this.clearAuth();
    }
  }

  // ---------------------------------------------------------------------------
  // System Health Check
  // ---------------------------------------------------------------------------
  async checkHealth() {
    const endpoint = `${this.baseUrl}/health/`;
    const startTime = performance.now();
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      const responseTimeMs = Math.round(performance.now() - startTime);

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        data: data,
        responseTimeMs: responseTimeMs,
        statusCode: response.status,
      };
    } catch (error) {
      const responseTimeMs = Math.round(performance.now() - startTime);
      return {
        success: false,
        error: error.message || 'Unable to connect to backend server',
        responseTimeMs: responseTimeMs,
        statusCode: null,
      };
    }
  }

  setBaseUrl(newUrl) {
    this.baseUrl = newUrl;
  }
}

export const api = new ApiService();
