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
