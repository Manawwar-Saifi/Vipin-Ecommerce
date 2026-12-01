/**
 * CSV generation service.
 *
 * Converts arrays of objects to CSV strings with proper escaping.
 * No external dependencies — pure Node.js.
 */

const escapeCsvField = (field) => {
  if (field === null || field === undefined) return '';
  const str = String(field);
  // If field contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const getNested = (obj, path) => {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : ''), obj);
};

/**
 * Convert array of objects to CSV string.
 *
 * @param {Array} data - Array of objects
 * @param {Array} columns - Array of { key, label } column definitions
 * @returns {string} CSV string with BOM for Excel compatibility
 */
export const toCsv = (data, columns) => {
  const header = columns.map((c) => escapeCsvField(c.label)).join(',');
  const rows = data.map((item) =>
    columns.map((c) => escapeCsvField(getNested(item, c.key))).join(',')
  );
  return `\uFEFF${header}\n${rows.join('\n')}`;
};

// ── Column definitions per report type ─────────────────────────────

export const ORDER_COLUMNS = [
  { key: 'orderNumber', label: 'Order Number' },
  { key: 'user.firstName', label: 'Customer First Name' },
  { key: 'user.lastName', label: 'Customer Last Name' },
  { key: 'user.email', label: 'Customer Email' },
  { key: 'total', label: 'Total (₹)' },
  { key: 'subtotal', label: 'Subtotal (₹)' },
  { key: 'discount', label: 'Discount (₹)' },
  { key: 'shippingCost', label: 'Shipping (₹)' },
  { key: 'taxAmount', label: 'Tax (₹)' },
  { key: 'paymentMethod', label: 'Payment Method' },
  { key: 'paymentStatus', label: 'Payment Status' },
  { key: 'orderStatus', label: 'Order Status' },
  { key: 'shippingAddress.fullName', label: 'Shipping Name' },
  { key: 'shippingAddress.city', label: 'City' },
  { key: 'shippingAddress.state', label: 'State' },
  { key: 'shippingAddress.postalCode', label: 'Pincode' },
  { key: 'createdAt', label: 'Order Date' },
];

export const PRODUCT_COLUMNS = [
  { key: 'name', label: 'Product Name' },
  { key: 'slug', label: 'Slug' },
  { key: 'sku', label: 'SKU' },
  { key: 'category.name', label: 'Category' },
  { key: 'brand.name', label: 'Brand' },
  { key: 'regularPrice', label: 'Regular Price (₹)' },
  { key: 'salePrice', label: 'Sale Price (₹)' },
  { key: 'stock', label: 'Stock' },
  { key: 'trackInventory', label: 'Track Inventory' },
  { key: 'status', label: 'Status' },
  { key: 'isFeatured', label: 'Featured' },
  { key: 'soldCount', label: 'Sold Count' },
  { key: 'createdAt', label: 'Created At' },
];

export const CUSTOMER_COLUMNS = [
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'role', label: 'Role' },
  { key: 'isActive', label: 'Active' },
  { key: 'isEmailVerified', label: 'Email Verified' },
  { key: 'createdAt', label: 'Created At' },
  { key: 'lastLogin', label: 'Last Login' },
];

export const COUPON_COLUMNS = [
  { key: 'code', label: 'Coupon Code' },
  { key: 'type', label: 'Type' },
  { key: 'value', label: 'Value' },
  { key: 'minOrderAmount', label: 'Min Order (₹)' },
  { key: 'maxDiscountAmount', label: 'Max Discount (₹)' },
  { key: 'usageLimit', label: 'Usage Limit' },
  { key: 'usedCount', label: 'Used Count' },
  { key: 'isActive', label: 'Active' },
  { key: 'expiresAt', label: 'Expires At' },
  { key: 'createdAt', label: 'Created At' },
];

export const INVENTORY_COLUMNS = [
  { key: 'name', label: 'Product Name' },
  { key: 'sku', label: 'SKU' },
  { key: 'category.name', label: 'Category' },
  { key: 'stock', label: 'Current Stock' },
  { key: 'lowStockThreshold', label: 'Low Stock Threshold' },
  { key: 'trackInventory', label: 'Track Inventory' },
  { key: 'allowBackorder', label: 'Allow Backorder' },
  { key: 'status', label: 'Status' },
];

const COLUMN_MAP = {
  orders: ORDER_COLUMNS,
  products: PRODUCT_COLUMNS,
  customers: CUSTOMER_COLUMNS,
  coupons: COUPON_COLUMNS,
  inventory: INVENTORY_COLUMNS,
};

export const getColumns = (type) => COLUMN_MAP[type] || ORDER_COLUMNS;
