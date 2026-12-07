/**
 * Who may open which admin page — mirrors the backend route guards
 * (backend/src/middleware/authorize.js + each module's routes).
 *
 * The backend is the real gate; this only stops the admin panel from showing
 * staff pages that would fail with 403 / empty data for them.
 *
 *   super_admin, admin   → everything
 *   sub_admin, editor    → only pages whose permission is in user.permissions
 */

export const FULL_ACCESS_ROLES = ['super_admin', 'admin'];
export const STAFF_ROLES = ['super_admin', 'admin', 'sub_admin', 'editor'];

/** Does this user hold a permission (e.g. 'order:view')? */
export function can(user, permission) {
  if (!user) return false;
  if (FULL_ACCESS_ROLES.includes(user.role)) return true;
  if (user.role === 'sub_admin' || user.role === 'editor') {
    return (user.permissions || []).includes(permission);
  }
  return false;
}

/**
 * Access rule per admin page. Longest matching path wins; '/admin' alone is
 * the dashboard (matched exactly).
 *   perm  — needs this permission
 *   roles — needs one of these roles (pages the backend guards by role)
 *   any   — every staff member (e.g. their own profile)
 */
const PAGE_RULES = [
  { path: '/admin', exact: true, perm: 'analytics:view' }, // dashboard stats
  { path: '/admin/profile', any: true },
  { path: '/admin/orders', perm: 'order:view' },
  { path: '/admin/products/new', perm: 'product:create' },
  { path: '/admin/products', perm: 'product:view' },
  { path: '/admin/categories', perm: 'category:view' },
  { path: '/admin/brands', perm: 'category:view' },
  { path: '/admin/tags', perm: 'category:view' },
  { path: '/admin/collections', perm: 'product:view' },
  { path: '/admin/users', roles: FULL_ACCESS_ROLES },
  { path: '/admin/analytics', perm: 'analytics:view' },
  { path: '/admin/reports', perm: 'analytics:view' },
  { path: '/admin/coupons', perm: 'coupon:view' },
  { path: '/admin/shipping', perm: 'settings:view' },
  { path: '/admin/tax', perm: 'settings:view' },
  { path: '/admin/returns', perm: 'return:view' },
  { path: '/admin/reviews', perm: 'review:view' },
  { path: '/admin/vendors', perm: 'vendor:view' },
  { path: '/admin/banners', perm: 'banner:view' },
  { path: '/admin/pages', perm: 'page:view' },
  { path: '/admin/activity-log', perm: 'activity_log:view' },
  { path: '/admin/integrations', perm: 'settings:view' },
  { path: '/admin/settings', perm: 'settings:view' },
];

function ruleFor(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  let best = null;
  for (const rule of PAGE_RULES) {
    const matches = rule.exact
      ? clean === rule.path
      : clean === rule.path || clean.startsWith(`${rule.path}/`);
    if (matches && (!best || rule.path.length > best.path.length)) best = rule;
  }
  return best;
}

/** May this user open this admin path? Unknown admin paths: full-access roles only. */
export function canOpenAdminPage(user, pathname) {
  if (!user || !STAFF_ROLES.includes(user.role)) return false;
  const rule = ruleFor(pathname);
  if (!rule) return FULL_ACCESS_ROLES.includes(user.role);
  if (rule.any) return true;
  if (rule.roles) return rule.roles.includes(user.role);
  return can(user, rule.perm);
}
