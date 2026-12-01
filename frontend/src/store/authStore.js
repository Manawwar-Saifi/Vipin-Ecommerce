import { create } from 'zustand';
import api from '../api/axios.js';

/**
 * Auth store (Zustand) — manages user state globally.
 *
 * Usage in any component:
 *   const { user, isAuthenticated, login, logout } = useAuthStore();
 */

const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // true until initial auth check completes
  csrf: null, // CSRF token for state-changing requests

  // ── Set user after login/register ─────────────────────────────────
  setUser: (user, { accessToken, csrf } = {}) => {
    set({ user, isAuthenticated: !!user, isLoading: false, csrf: csrf || null });
  },

  // ── Login ─────────────────────────────────────────────────────────
  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { user, accessToken, csrf } = data.data;

    localStorage.setItem('accessToken', accessToken);
    set({ user, isAuthenticated: true, isLoading: false, csrf: csrf || null });

    return data;
  },

  // ── Register ──────────────────────────────────────────────────────
  register: async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    const { user, accessToken, csrf } = data.data;

    localStorage.setItem('accessToken', accessToken);
    set({ user, isAuthenticated: true, isLoading: false, csrf: csrf || null });

    return data;
  },

  // ── Logout ────────────────────────────────────────────────────────
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors — we're logging out anyway
    }
    localStorage.removeItem('accessToken');
    set({ user: null, isAuthenticated: false, isLoading: false, csrf: null });
  },

  // ── Check auth on app load (called once in App.jsx) ───────────────
  checkAuth: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false, csrf: null });
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.data, isAuthenticated: true, isLoading: false });
    } catch {
      // Token expired or invalid — try refresh
      try {
        const { data: refreshData } = await api.post('/auth/refresh-token');
        const { accessToken, csrf } = refreshData.data;
        localStorage.setItem('accessToken', accessToken);

        const { data } = await api.get('/auth/me');
        set({ user: data.data, isAuthenticated: true, isLoading: false, csrf: csrf || null });
      } catch {
        // Refresh also failed
        localStorage.removeItem('accessToken');
        set({ user: null, isAuthenticated: false, isLoading: false, csrf: null });
      }
    }
  },
}));

export default useAuthStore;
