/**
 * Where the access token lives: in memory only.
 *
 * The token is never written to localStorage/sessionStorage, so a script
 * injected later (XSS, a bad browser extension) can't lift a long-lived copy
 * out of storage. After a page reload the token is gone and the app gets a
 * fresh one from POST /auth/refresh-token, which uses the httpOnly refresh
 * cookie the browser sends automatically.
 *
 * localStorage only keeps a non-secret hint ("this browser has signed in"),
 * so guests don't fire a refresh request — and get a 401 — on every visit.
 * It also lets other tabs notice a logout (see App.jsx storage listener).
 */

export const SESSION_HINT_KEY = 'bw_has_session';
const LEGACY_TOKEN_KEY = 'accessToken'; // where older builds stored the token

let accessToken = null;

export const getAccessToken = () => accessToken;

export function setAccessToken(token) {
  accessToken = token;
  try {
    localStorage.setItem(SESSION_HINT_KEY, '1');
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch { /* storage blocked — the in-memory token still works */ }
}

export function clearAccessToken() {
  accessToken = null;
  try {
    localStorage.removeItem(SESSION_HINT_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch { /* storage blocked */ }
}

/**
 * Has this browser signed in before (and not signed out)? A token left in
 * localStorage by an older build counts once; it is deleted, never used.
 */
export function hasSessionHint() {
  try {
    const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
    if (legacy) {
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.setItem(SESSION_HINT_KEY, '1');
      return true;
    }
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}
