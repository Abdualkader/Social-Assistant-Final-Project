/**
 * Social Assistant Platform - API Service
 * Handles all communication between frontend and backend.
 * Provides JWT token lifecycle management, authentication helpers, and error handling.
 */

function resolveDefaultApiBase() {
  if (typeof window !== 'undefined' && window.API_BASE_URL) {
    return window.API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, port, origin } = window.location;
    if (protocol === 'file:') {
      return 'http://127.0.0.1:8005/api';
    }
    if ((hostname === '127.0.0.1' || hostname === 'localhost') && ['5500', '3000', '8080'].includes(port)) {
      return 'http://127.0.0.1:8005/api';
    }
    if (origin && origin !== 'null') {
      return `${origin}/api`;
    }
  }
  return 'http://127.0.0.1:8005/api';
}

const DEFAULT_API_BASE = resolveDefaultApiBase();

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
        const connErr = new Error(`Unable to connect to the backend server (${this.baseUrl}). Please verify the server is running.`);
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

  // ---------------------------------------------------------------------------
  // Activity Library API Endpoints (Week 6)
  // ---------------------------------------------------------------------------
  async getActivities({ category = '', difficulty = '', search = '' } = {}) {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (difficulty) params.append('difficulty', difficulty);
    if (search) params.append('search', search);

    const queryString = params.toString();
    const endpoint = queryString ? `/v1/activities/?${queryString}` : '/v1/activities/';
    return this.request(endpoint, { method: 'GET' });
  }

  async getActivity(activityId) {
    return this.request(`/v1/activities/${activityId}/`, { method: 'GET' });
  }

  async createActivity(activityData) {
    return this.request('/v1/activities/', {
      method: 'POST',
      body: JSON.stringify(activityData),
    });
  }

  async getActivityCategories() {
    return this.request('/v1/activities/categories/', { method: 'GET' });
  }

  // ---------------------------------------------------------------------------
  // Activity Assignment & Completion API Endpoints (Week 7)
  // ---------------------------------------------------------------------------
  async getChildActivities(childId, { status = '', completed = null } = {}) {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (completed !== null && completed !== undefined && completed !== '') {
      params.append('completed', String(completed));
    }
    const qs = params.toString();
    const endpoint = qs ? `/v1/children/${childId}/activities/?${qs}` : `/v1/children/${childId}/activities/`;
    return this.request(endpoint, { method: 'GET' });
  }

  async getActivityLogs({ child_id = '', activity_id = '', status = '', completed = null } = {}) {
    const params = new URLSearchParams();
    if (child_id) params.append('child_id', child_id);
    if (activity_id) params.append('activity_id', activity_id);
    if (status) params.append('status', status);
    if (completed !== null && completed !== undefined && completed !== '') {
      params.append('completed', String(completed));
    }
    const qs = params.toString();
    const endpoint = qs ? `/v1/activity-logs/?${qs}` : '/v1/activity-logs/';
    return this.request(endpoint, { method: 'GET' });
  }

  async getActivityLog(logId) {
    return this.request(`/v1/activity-logs/${logId}/`, { method: 'GET' });
  }

  async assignActivity({ child_id, activity_id, notes = '' }) {
    return this.request('/v1/activity-logs/', {
      method: 'POST',
      body: JSON.stringify({ child_id, activity_id, notes }),
    });
  }

  async completeActivity(logId, { score = null, notes = '', assignment_status = 'COMPLETED' }) {
    return this.request(`/v1/activity-logs/${logId}/`, {
      method: 'PUT',
      body: JSON.stringify({ score, notes, assignment_status }),
    });
  }

  async deleteActivityLog(logId) {
    return this.request(`/v1/activity-logs/${logId}/`, {
      method: 'DELETE',
    });
  }

  // ---------------------------------------------------------------------------
  // Behavior Logging API Endpoints (Week 8)
  // ---------------------------------------------------------------------------
  async getChildBehaviorLogs(childId, { intensity = '', min_intensity = '', date = '', date_from = '', date_to = '', behavior_type = '' } = {}) {
    const params = new URLSearchParams();
    if (intensity) params.append('intensity', intensity);
    if (min_intensity) params.append('min_intensity', min_intensity);
    if (date) params.append('date', date);
    if (date_from) params.append('date_from', date_from);
    if (date_to) params.append('date_to', date_to);
    if (behavior_type) params.append('behavior_type', behavior_type);

    const qs = params.toString();
    const endpoint = qs ? `/v1/children/${childId}/behavior-logs/?${qs}` : `/v1/children/${childId}/behavior-logs/`;
    return this.request(endpoint, { method: 'GET' });
  }

  async getBehaviorLogs({ child_id = '', intensity = '', min_intensity = '', date = '', date_from = '', date_to = '', behavior_type = '' } = {}) {
    const params = new URLSearchParams();
    if (child_id) params.append('child_id', child_id);
    if (intensity) params.append('intensity', intensity);
    if (min_intensity) params.append('min_intensity', min_intensity);
    if (date) params.append('date', date);
    if (date_from) params.append('date_from', date_from);
    if (date_to) params.append('date_to', date_to);
    if (behavior_type) params.append('behavior_type', behavior_type);

    const qs = params.toString();
    const endpoint = qs ? `/v1/behavior-logs/?${qs}` : '/v1/behavior-logs/';
    return this.request(endpoint, { method: 'GET' });
  }

  async getBehaviorLog(logId) {
    return this.request(`/v1/behavior-logs/${logId}/`, { method: 'GET' });
  }

  async createChildBehaviorLog(childId, behaviorData) {
    return this.request(`/v1/children/${childId}/behavior-logs/`, {
      method: 'POST',
      body: JSON.stringify(behaviorData),
    });
  }

  async createBehaviorLog(behaviorData) {
    return this.request('/v1/behavior-logs/', {
      method: 'POST',
      body: JSON.stringify(behaviorData),
    });
  }

  async updateBehaviorLog(logId, behaviorData) {
    return this.request(`/v1/behavior-logs/${logId}/`, {
      method: 'PUT',
      body: JSON.stringify(behaviorData),
    });
  }

  async deleteBehaviorLog(logId) {
    return this.request(`/v1/behavior-logs/${logId}/`, {
      method: 'DELETE',
    });
  }

  // ---------------------------------------------------------------------------
  // AI Assistant Guidance API Endpoints (Week 9)
  // ---------------------------------------------------------------------------
  async sendAIChat(childId, message) {
    return this.request('/v1/ai/chat/', {
      method: 'POST',
      body: JSON.stringify({
        child_id: Number(childId),
        message: message.trim(),
      }),
    });
  }

  async getAIHistory(childId = null) {
    let endpoint = '/v1/ai/history/';
    if (childId) {
      endpoint += `?child_id=${encodeURIComponent(childId)}`;
    }
    return this.request(endpoint, { method: 'GET' });
  }

  // ---------------------------------------------------------------------------
  // Progress Analytics API Endpoints (Week 11)
  // ---------------------------------------------------------------------------
  async getChildAnalytics(childId, days = 30) {
    const q = days ? `?days=${encodeURIComponent(days)}` : '';
    return this.request(`/v1/children/${childId}/analytics/${q}`, { method: 'GET' });
  }

  async getAnalyticsSummary(days = 30) {
    const q = days ? `?days=${encodeURIComponent(days)}` : '';
    return this.request(`/v1/analytics/summary/${q}`, { method: 'GET' });
  }

  // ---------------------------------------------------------------------------
  // Progress Reports API Endpoints (Week 12)
  // ---------------------------------------------------------------------------
  async getChildReports(childId) {
    return this.request(`/v1/children/${childId}/reports/`, { method: 'GET' });
  }

  async getReports() {
    return this.request('/v1/reports/', { method: 'GET' });
  }

  async getReport(reportId) {
    return this.request(`/v1/reports/${reportId}/`, { method: 'GET' });
  }

  async generateReport(data) {
    if (data.child_id) {
      return this.request(`/v1/children/${data.child_id}/reports/`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
    return this.request('/v1/reports/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteReport(reportId) {
    return this.request(`/v1/reports/${reportId}/`, {
      method: 'DELETE',
    });
  }

  // ---------------------------------------------------------------------------
  // Specialist Caseload & Assignments API Endpoints (Week 13)
  // ---------------------------------------------------------------------------
  async getSpecialistDashboard() {
    return this.request('/v1/specialist/dashboard/', { method: 'GET' });
  }

  async getSpecialistsDirectory() {
    return this.request('/v1/specialists/', { method: 'GET' });
  }

  async getSpecialistAssignments() {
    return this.request('/v1/specialist/assignments/', { method: 'GET' });
  }

  async createSpecialistAssignment(data) {
    return this.request('/v1/specialist/assignments/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async approveSpecialistAssignment(assignmentId, isApproved = true) {
    return this.request(`/v1/specialist/assignments/${assignmentId}/approve/`, {
      method: 'POST',
      body: JSON.stringify({ is_approved: isApproved }),
    });
  }

  async deleteSpecialistAssignment(assignmentId) {
    return this.request(`/v1/specialist/assignments/${assignmentId}/`, {
      method: 'DELETE',
    });
  }

  // ---------------------------------------------------------------------------
  // Community Forum & Peer Support API Endpoints (Week 14)
  // ---------------------------------------------------------------------------
  async getCommunityPosts({ category = null, search = null, status = null } = {}) {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.append('category', category);
    if (search && search.trim()) params.append('search', search.trim());
    if (status) params.append('status', status);

    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/v1/community/posts/${queryStr}`, { method: 'GET' });
  }

  async getCommunityPost(postId) {
    return this.request(`/v1/community/posts/${postId}/`, { method: 'GET' });
  }

  async createCommunityPost(data) {
    return this.request('/v1/community/posts/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCommunityPost(postId, data) {
    return this.request(`/v1/community/posts/${postId}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCommunityPost(postId) {
    return this.request(`/v1/community/posts/${postId}/`, {
      method: 'DELETE',
    });
  }

  async getCommunityComments(postId) {
    return this.request(`/v1/community/posts/${postId}/comments/`, { method: 'GET' });
  }

  async createCommunityComment(postId, content) {
    return this.request(`/v1/community/posts/${postId}/comments/`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async deleteCommunityComment(commentId) {
    return this.request(`/v1/community/comments/${commentId}/`, {
      method: 'DELETE',
    });
  }

  async getCommunityCategories() {
    return this.request('/v1/community/categories/', { method: 'GET' });
  }

  async moderateCommunityPost(postId, moderationStatus) {
    return this.request(`/v1/community/posts/${postId}/moderate/`, {
      method: 'PATCH',
      body: JSON.stringify({ moderation_status: moderationStatus }),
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
