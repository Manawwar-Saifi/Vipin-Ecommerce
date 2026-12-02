import { create } from 'zustand';
import api from '../api/axios.js';
import queryClient from '../lib/queryClient.js';
import { mergeCartApi } from '../api/cartApi.js';
import useGuestCartStore from './guestCartStore.js';

/**
 * Auth store (Zustand) — manages user state globally.
 *
 * Usage in any component:
 *   const { user, isAuthenticated, login, logout } = useAuthStore();
 *
 * The CSRF token is NOT kept here: the axios client reads it from the `csrf`
 * claim inside the access token on every request (see api/axios.js).
 */

/**
 * Move anything the visitor added to the cart as a guest into their server
 * cart. Never throws — a failed merge must not block login.
 */
async function mergeGuestCart() {
  const guest = useGuestCartStore.getState();
  if (!guest.items.length) return;
  try {
    await mergeCartApi(
      guest.items.map((i) => ({
        product: i.product._id,
        variant: i.variantId || null,
        quantity: i.quantity,
      }))
    );
    guest.clearCart();
  } catch {
    // Keep the guest items so the user can retry; nothing else to do here
  }
}

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // true until initial auth check completes

  // ── Set/replace the current user (e.g. after a profile update) ────
  setUser: (user) => {
    set({ user, isAuthenticated: !!user, isLoading: false });
  },

  // ── Forget the session locally (token already invalid / logged out) ─
  clearSession: () => {
    localStorage.removeItem('accessToken');
    // Drop every cached query so the next user in this tab never sees the
    // previous user's cart, orders, addresses, etc.
    queryClient.clear();
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  // ── Login ─────────────────────────────────────────────────────────
  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { user, accessToken } = data.data;

    queryClient.clear(); // discard any guest/previous-user cache
    localStorage.setItem('accessToken', accessToken);
    await mergeGuestCart();
    set({ user, isAuthenticated: true, isLoading: false });

    return data;
  },

  // ── Register ──────────────────────────────────────────────────────
  register: async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    const { user, accessToken } = data.data;

    queryClient.clear();
    localStorage.setItem('accessToken', accessToken);
    await mergeGuestCart();
    set({ user, isAuthenticated: true, isLoading: false });

    return data;
  },

  // ── Logout ────────────────────────────────────────────────────────
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors — we're logging out anyway
    }
    useAuthStore.getState().clearSession();
  },

  // ── Check auth on app load (called once in App.jsx) ───────────────
  checkAuth: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      // If the access token has expired, the axios interceptor refreshes it
      // and retries this request transparently.
      const { data } = await api.get('/auth/me');
      set({ user: data.data, isAuthenticated: true, isLoading: false });
    } catch {
      useAuthStore.getState().clearSession();
    }
  },
}));

export default useAuthStore;
