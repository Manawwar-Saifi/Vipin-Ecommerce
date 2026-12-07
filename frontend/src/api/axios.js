import axios from 'axios';
import useAuthStore from '../store/authStore';
import { getAccessToken, setAccessToken, hasSessionHint } from '../lib/session';

/**
 * Axios instance configured for the BudsWiser backend.
 *
 * Features:
 * - Base URL from .env
 * - Auto-attaches the in-memory access token to every request
 * - On 401: silently refreshes token and retries the failed request
 *   (one shared refresh at a time — see refreshSession)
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
    const token = getAccessToken();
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

// ── Refresh: one request at a time ───────────────────────────────────
// Every caller (app start-up, any number of failed requests) shares the same
// in-flight refresh. Two parallel refreshes would race to rotate the same
// refresh cookie.
let refreshPromise = null;

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh-token')
      .then(({ data }) => {
        const token = data.data.accessToken;
        setAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// ── Response interceptor: handle 401 + auto-refresh ─────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 (unauthorized) and not on refresh/login endpoints
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh-token') ||
      originalRequest.url?.includes('/auth/register')
    ) {
      return Promise.reject(error);
    }

    // A guest who never signed in has no refresh cookie — don't ask
    if (!getAccessToken() && !hasSessionHint()) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      await refreshSession();
      // The request interceptor attaches the new token + CSRF header
      return api(originalRequest);
    } catch {
      // Refresh failed — the session is over. Clear it and let the route
      // guards send the user to /login if the current page needs auth.
      // (No hard redirect: guests on public pages must keep browsing.)
      useAuthStore.getState().clearSession();

      // Surface the ORIGINAL error (e.g. 401 "login required") to the caller
      return Promise.reject(error);
    }
  }
);

export default api;
