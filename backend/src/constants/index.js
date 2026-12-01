/**
 * Application-wide constants.
 *
 * Every enum, status, and magic number lives HERE — not scattered
 * across models and controllers. Import what you need:
 *
 *   import { ROLES, ORDER_STATUS } from '../constants/index.js';
 */

// ── User Roles ──────────────────────────────────────────────────────
export const ROLES = {
  SUPER_ADMIN: 'super_admin', // Full access, can create/manage other admins
  ADMIN: 'admin',             // Full access, created by super_admin
  SUB_ADMIN: 'sub_admin',     // Limited admin — permissions assigned by admin
  EDITOR: 'editor',           // Content only — products, categories, banners, pages
  VENDOR: 'vendor',           // Manages own products/orders
  CUSTOMER: 'customer',       // Default role for shoppers
};

// ── Permissions ─────────────────────────────────────────────────────
// Granular permissions that can be assigned to sub_admin and editor roles.
// super_admin and admin have ALL permissions by default.
// customer and vendor don't use this system (they have fixed access).
export const PERMISSIONS = {
  // Products
  PRODUCT_VIEW: 'product:view',
  PRODUCT_CREATE: 'product:create',
  PRODUCT_EDIT: 'product:edit',
  PRODUCT_DELETE: 'product:delete',

  // Categories
  CATEGORY_VIEW: 'category:view',
  CATEGORY_CREATE: 'category:create',
  CATEGORY_EDIT: 'category:edit',
  CATEGORY_DELETE: 'category:delete',

  // Orders
  ORDER_VIEW: 'order:view',
  ORDER_EDIT: 'order:edit',       // update status, add notes
  ORDER_DELETE: 'order:delete',   // cancel/refund

  // Users
  USER_VIEW: 'user:view',
  USER_EDIT: 'user:edit',         // change role, deactivate
  USER_DELETE: 'user:delete',

  // Coupons
  COUPON_VIEW: 'coupon:view',
  COUPON_CREATE: 'coupon:create',
  COUPON_EDIT: 'coupon:edit',
  COUPON_DELETE: 'coupon:delete',

  // Reviews
  REVIEW_VIEW: 'review:view',
  REVIEW_MODERATE: 'review:moderate', // approve/reject/delete

  // Banners
  BANNER_VIEW: 'banner:view',
  BANNER_CREATE: 'banner:create',
  BANNER_EDIT: 'banner:edit',
  BANNER_DELETE: 'banner:delete',

  // Pages
  PAGE_VIEW: 'page:view',
  PAGE_CREATE: 'page:create',
  PAGE_EDIT: 'page:edit',
  PAGE_DELETE: 'page:delete',

  // Analytics
  ANALYTICS_VIEW: 'analytics:view',

  // Settings
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_EDIT: 'settings:edit',

  // Vendors
  VENDOR_VIEW: 'vendor:view',
  VENDOR_APPROVE: 'vendor:approve',

  // Returns
  RETURN_VIEW: 'return:view',
  RETURN_MANAGE: 'return:manage',  // approve/reject

  // Activity Log
  ACTIVITY_LOG_VIEW: 'activity_log:view',
};

// All permissions as an array (useful for super_admin/admin)
export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

// Default permission sets for quick role setup
export const ROLE_PRESETS = {
  // Editor: content management only (no delete, no users, no settings)
  editor: [
    PERMISSIONS.PRODUCT_VIEW, PERMISSIONS.PRODUCT_CREATE, PERMISSIONS.PRODUCT_EDIT,
    PERMISSIONS.CATEGORY_VIEW, PERMISSIONS.CATEGORY_CREATE, PERMISSIONS.CATEGORY_EDIT,
    PERMISSIONS.BANNER_VIEW, PERMISSIONS.BANNER_CREATE, PERMISSIONS.BANNER_EDIT,
    PERMISSIONS.PAGE_VIEW, PERMISSIONS.PAGE_CREATE, PERMISSIONS.PAGE_EDIT,
    PERMISSIONS.REVIEW_VIEW,
    PERMISSIONS.ORDER_VIEW,
  ],

  // Sub-admin: most things except user management and settings
  sub_admin: [
    PERMISSIONS.PRODUCT_VIEW, PERMISSIONS.PRODUCT_CREATE, PERMISSIONS.PRODUCT_EDIT, PERMISSIONS.PRODUCT_DELETE,
    PERMISSIONS.CATEGORY_VIEW, PERMISSIONS.CATEGORY_CREATE, PERMISSIONS.CATEGORY_EDIT, PERMISSIONS.CATEGORY_DELETE,
    PERMISSIONS.ORDER_VIEW, PERMISSIONS.ORDER_EDIT,
    PERMISSIONS.COUPON_VIEW, PERMISSIONS.COUPON_CREATE, PERMISSIONS.COUPON_EDIT, PERMISSIONS.COUPON_DELETE,
    PERMISSIONS.REVIEW_VIEW, PERMISSIONS.REVIEW_MODERATE,
    PERMISSIONS.BANNER_VIEW, PERMISSIONS.BANNER_CREATE, PERMISSIONS.BANNER_EDIT, PERMISSIONS.BANNER_DELETE,
    PERMISSIONS.PAGE_VIEW, PERMISSIONS.PAGE_CREATE, PERMISSIONS.PAGE_EDIT, PERMISSIONS.PAGE_DELETE,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.RETURN_VIEW, PERMISSIONS.RETURN_MANAGE,
    PERMISSIONS.VENDOR_VIEW,
  ],
};

// ── Product ─────────────────────────────────────────────────────────
export const PRODUCT_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  ARCHIVED: 'archived',
};

export const PRODUCT_TYPE = {
  SIMPLE: 'simple',
  VARIABLE: 'variable',
  DIGITAL: 'digital',
  GROUPED: 'grouped',
};

// ── Order ───────────────────────────────────────────────────────────
export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURN_REQUESTED: 'return_requested',
  RETURNED: 'returned',
  REFUNDED: 'refunded',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
};

export const PAYMENT_METHOD = {
  STRIPE: 'stripe',
  RAZORPAY: 'razorpay',
  COD: 'cod',
};

// ── Pricing ─────────────────────────────────────────────────────────
export const DISCOUNT_TYPE = {
  PERCENTAGE: 'percentage',
  FIXED: 'fixed',
};

export const COUPON_TYPE = {
  PERCENTAGE: 'percentage',
  FIXED: 'fixed',
  FREE_SHIPPING: 'free_shipping',
  BUY_X_GET_Y: 'buy_x_get_y',
};

// ── Shipping ────────────────────────────────────────────────────────
export const SHIPPING_CLASS = {
  STANDARD: 'standard',
  EXPRESS: 'express',
  OVERNIGHT: 'overnight',
};

// ── Address ─────────────────────────────────────────────────────────
export const ADDRESS_TYPE = {
  HOME: 'home',
  WORK: 'work',
  OTHER: 'other',
};

// ── Notifications ───────────────────────────────────────────────────
export const NOTIFICATION_TYPE = {
  ORDER: 'order',
  PROMO: 'promo',
  STOCK: 'stock',
  SYSTEM: 'system',
};

// ── Banners ─────────────────────────────────────────────────────────
export const BANNER_POSITION = {
  HERO: 'hero',
  SIDEBAR: 'sidebar',
  POPUP: 'popup',
};

// ── Return / Refund ─────────────────────────────────────────────────
export const RETURN_STATUS = {
  REQUESTED: 'requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SHIPPED_BACK: 'shipped_back',
  RECEIVED: 'received',
  COMPLETED: 'completed',
};

// ── Pagination defaults ─────────────────────────────────────────────
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

// ── File upload limits ──────────────────────────────────────────────
export const UPLOAD = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5 MB
  MAX_FILES: 10,
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
};

// ── Stock ───────────────────────────────────────────────────────────
export const STOCK = {
  LOW_THRESHOLD: 10,
};
