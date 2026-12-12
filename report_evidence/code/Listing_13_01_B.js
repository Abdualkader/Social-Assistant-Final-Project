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
        const connErr = new Error('Unable to connect to the backend server. Please verify backend is running on 127.0.0.1:8005.');
        connErr.status = 0;
        connErr.code = 'NETWORK_ERROR';
        throw connErr;
      }
      throw error;
    }
  }
