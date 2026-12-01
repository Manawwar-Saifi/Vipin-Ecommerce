import ApiError from '../utils/ApiError.js';
import { ROLES } from '../constants/index.js';

/**
 * Role & permission-based authorization middleware.
 *
 * Two ways to protect routes:
 *
 * 1. BY ROLE — check if user has one of the allowed roles:
 *    router.delete('/users/:id', auth, authorize('super_admin', 'admin'), deleteUser);
 *
 * 2. BY PERMISSION — check if user has a specific permission:
 *    router.delete('/products/:id', auth, hasPermission('product:delete'), deleteProduct);
 *    router.put('/orders/:id/status', auth, hasPermission('order:edit'), updateOrder);
 *
 * HOW PERMISSIONS WORK:
 *   - super_admin & admin → have ALL permissions automatically (no check needed)
 *   - sub_admin & editor  → have only the permissions assigned in user.permissions[]
 *   - vendor & customer   → don't use permission system (fixed access via role check)
 *
 * MUST be used AFTER the `auth` middleware (needs req.user).
 */

// ── Role-based check ────────────────────────────────────────────────

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(
        `Role '${req.user.role}' is not authorized to access this resource`
      );
    }

    next();
  };
};

// ── Permission-based check ──────────────────────────────────────────

/**
 * Check if user has a specific permission.
 *
 * @param {string} permission - Permission key (e.g. 'product:delete')
 *
 * @example
 *   router.delete('/products/:id', auth, hasPermission('product:delete'), deleteProduct);
 *   router.put('/settings', auth, hasPermission('settings:edit'), updateSettings);
 */
export const hasPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { role, permissions = [] } = req.user;

    // super_admin and admin have ALL permissions — no need to check
    if (role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN) {
      return next();
    }

    // sub_admin and editor — check their assigned permissions
    if (role === ROLES.SUB_ADMIN || role === ROLES.EDITOR) {
      if (permissions.includes(permission)) {
        return next();
      }

      throw ApiError.forbidden(
        `You don't have the '${permission}' permission`
      );
    }

    // vendor and customer — they shouldn't hit permission-protected routes
    throw ApiError.forbidden(
      `Role '${role}' is not authorized to access this resource`
    );
  };
};

/**
 * Check if user has ALL of the specified permissions.
 *
 * @param {...string} requiredPermissions - Multiple permissions to check
 *
 * @example
 *   router.put('/products/:id',
 *     auth,
 *     hasAllPermissions('product:edit', 'product:view'),
 *     updateProduct
 *   );
 */
export const hasAllPermissions = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { role, permissions = [] } = req.user;

    // super_admin and admin bypass
    if (role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN) {
      return next();
    }

    if (role === ROLES.SUB_ADMIN || role === ROLES.EDITOR) {
      const missing = requiredPermissions.filter((p) => !permissions.includes(p));

      if (missing.length === 0) {
        return next();
      }

      throw ApiError.forbidden(
        `Missing permissions: ${missing.join(', ')}`
      );
    }

    throw ApiError.forbidden(
      `Role '${role}' is not authorized to access this resource`
    );
  };
};
