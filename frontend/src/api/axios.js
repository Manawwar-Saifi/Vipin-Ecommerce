import axios from 'axios';
import useAuthStore from '../store/authStore';

/**
 * Axios instance configured for the BudsWiser backend.
 *
 * Features:
 * - Base URL from .env
 * - Auto-attaches access token to every request
 * - On 401: silently refreshes token and retries the failed request
 * - Credentials (cookies) included for refresh token
 * - CSRF token (X-CSRF-Token) on state-changing requests
 */

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true, // send cookies (refresh token)
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── CSRF: read the claim embedded in the access token ────────────────
// The backend puts a random `csrf` claim in every access token and requires
// it back in X-CSRF-Token. Reading it from the token being sent (rather than
// keeping a separate copy in the store) means it survives page reloads and
// silent token refreshes.
function getCsrfFromToken(token) {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json).csrf || null;
  } catch {
    return null;
  }
}

// ── Request interceptor: attach access token + CSRF token ─────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;

      // Attach CSRF token on state-changing requests
      const stateChanging = ['post', 'put', 'patch', 'delete'].includes(
        (config.method || 'get').toLowerCase()
      );
      const csrf = stateChanging ? getCsrfFromToken(token) : null;
      if (csrf) {
        config.headers['X-CSRF-Token'] = csrf;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 + auto-refresh ─────────────────
let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 (unauthorized) and not on refresh/login endpoints
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh-token') ||
      originalRequest.url?.includes('/auth/register')
    ) {
      return Promise.reject(error);
    }

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Call refresh endpoint (cookie sends refresh token automatically)
      const { data } = await api.post('/auth/refresh-token');
      const newToken = data.data.accessToken;

      // Save new token
      localStorage.setItem('accessToken', newToken);

      // Retry all queued requests
      processQueue(null, newToken);

      // Retry the original request
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      // Refresh failed — the session is over. Clear it and let the route
      // guards send the user to /login if the current page needs auth.
      // (No hard redirect: guests on public pages must keep browsing.)
      processQueue(refreshError, null);
      localStorage.removeItem('accessToken');
      useAuthStore.getState().clearSession();

      // Surface the ORIGINAL error (e.g. 401 "login required") to the caller
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
