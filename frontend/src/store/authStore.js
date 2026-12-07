import { create } from 'zustand';
import api, { refreshSession } from '../api/axios.js';
import { setAccessToken, clearAccessToken, hasSessionHint } from '../lib/session.js';
import queryClient from '../lib/queryClient.js';
import { mergeCartApi } from '../api/cartApi.js';
import useGuestCartStore from './guestCartStore.js';

/**
 * Auth store (Zustand) — manages user state globally.
 *
 * Usage in any component:
 *   const { user, isAuthenticated, login, logout } = useAuthStore();
 *
 * The access token is NOT kept here or in localStorage — it lives in memory
 * (lib/session.js) and is restored after a reload via the refresh cookie.
 * The CSRF token is read from the access token's `csrf` claim (api/axios.js).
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
    clearAccessToken();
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
    setAccessToken(accessToken);
    await mergeGuestCart();
    set({ user, isAuthenticated: true, isLoading: false });

    return data;
  },

  // ── Register ──────────────────────────────────────────────────────
  register: async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    const { user, accessToken } = data.data;

    queryClient.clear();
    setAccessToken(accessToken);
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

  // ── Sign out on every device ──────────────────────────────────────
  logoutAll: async () => {
    await api.post('/auth/logout-all');
    useAuthStore.getState().clearSession();
  },

  // ── Restore the session on app load (called once in App.jsx) ──────
  checkAuth: async () => {
    // Never signed in on this browser → guest, no network call
    if (!hasSessionHint()) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      // The access token isn't stored anywhere — get a fresh one with the
      // httpOnly refresh cookie, then load the user.
      await refreshSession();
      const { data } = await api.get('/auth/me');
      set({ user: data.data, isAuthenticated: true, isLoading: false });
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        // The session really is over (expired, revoked, signed out elsewhere)
        useAuthStore.getState().clearSession();
      } else {
        // Network/server error: show as signed out for now but keep the hint,
        // so the next page load tries again instead of forgetting the session
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    }
  },
}));

export default useAuthStore;
