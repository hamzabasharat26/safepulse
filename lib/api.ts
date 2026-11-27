// lib/api.ts
import { useAuthStore } from '../stores/authStore';
import { useUIStore } from '../stores/uiStore';

interface FetchOptions extends RequestInit {
  body?: any;
}

// Public endpoints that don't require authentication
const PUBLIC_PATHS = ['/auth/signup', '/auth/login', '/card/', '/health', '/actions/'];

export const apiRequest = async (url: string, options: FetchOptions = {}) => {
  const { token, logout } = useAuthStore.getState();
  const { showToast } = useUIStore.getState();

  // Guard: skip API call if not authenticated and endpoint requires auth
  const isPublic = PUBLIC_PATHS.some(path => url.includes(path));
  if (!token && !isPublic) {
    throw {
      message: 'Not authenticated',
      code: 'NOT_AUTHENTICATED',
      status: 401
    };
  }

  const headers = new Headers(options.headers);
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isMultipart = options.body instanceof FormData;
  
  if (!isMultipart && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const fetchOptions: RequestInit = {
    ...options,
    headers,
  };

  if (options.body && !isMultipart) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, fetchOptions);
    
    // Parse JSON safely
    const text = await response.text();
    let json: any = {};
    if (text) {
      try {
        json = JSON.parse(text);
      } catch (e) {
        json = {};
      }
    }

    if (!response.ok) {
      const errorMsg = json.detail?.error || json.error || 'An unexpected error occurred';
      const errorCode = json.detail?.code || json.code;

      // Handle authentication errors and user profile not found
      if (response.status === 401 && (errorCode === 'INVALID_TOKEN' || errorCode === 'NOT_AUTHENTICATED')) {
        await logout();
        showToast('Session expired. Please sign in again.', 'danger');
      } else if (response.status === 404 && errorCode === 'USER_NOT_FOUND') {
        // User profile was deleted or database was reset
        await logout();
        showToast('Your session is invalid. Please sign in again.', 'danger');
      } else {
        showToast(errorMsg, 'danger');
      }
      
      throw {
        message: errorMsg,
        code: errorCode || 'SERVER_ERROR',
        status: response.status
      };
    }

    return json;
  } catch (err: any) {
    if (err.message && err.code) {
      throw err;
    }
    // Network connectivity error
    const msg = 'Unable to connect to the server. Please check your internet connection.';
    showToast(msg, 'danger');
    throw {
      message: msg,
      code: 'NETWORK_ERROR',
      status: 0
    };
  }
};
