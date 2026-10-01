/**
 * Social Assistant Platform - API Service
 * Handles all communication between frontend and backend.
 */

// Dynamically determine or configure Backend API Base URL
const DEFAULT_API_BASE = 'http://127.0.0.1:8000/api';

export class ApiService {
  constructor(baseUrl = DEFAULT_API_BASE) {
    this.baseUrl = baseUrl;
  }

  /**
   * Health-check query: GET /api/health/
   * Returns: { status: 'ok', ... } or error details
   */
  async checkHealth() {
    const endpoint = `${this.baseUrl}/health/`;
    const startTime = performance.now();
    
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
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

  /**
   * Update base URL if running on a custom port
   */
  setBaseUrl(newUrl) {
    this.baseUrl = newUrl;
  }
}

export const api = new ApiService();
