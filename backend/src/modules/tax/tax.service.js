import Tax from './tax.model.js';

/**
 * Tax service — internal use only (no routes).
 * Called by order service during checkout.
 */

/** Default tax rate if no rule matches */
const DEFAULT_TAX_RATE = 18; // 18% GST
const DEFAULT_TAX_NAME = 'GST';

/**
 * Calculate tax for an order.
 * @param {number} subtotal - Order subtotal (after discount, before shipping)
 * @param {string} country - Destination country
 * @param {string} state - Destination state
 * @returns {{ taxRate, taxAmount, taxName, isInclusive }}
 */
export const calculateTax = async (subtotal, country = 'India', state = '') => {
  // Try to find specific state rule first, then country rule
  let taxRule = null;

  if (state) {
    taxRule = await Tax.findOne({ country, state, isActive: true });
  }

  if (!taxRule) {
    taxRule = await Tax.findOne({ country, state: '', isActive: true });
  }

  const taxRate = taxRule?.taxRate ?? DEFAULT_TAX_RATE;
  const taxName = taxRule?.taxName ?? DEFAULT_TAX_NAME;
  const isInclusive = taxRule?.isInclusive ?? false;

  let taxAmount;
  if (isInclusive) {
    // Price already includes tax — extract it
    taxAmount = subtotal - subtotal / (1 + taxRate / 100);
  } else {
    // Tax is added on top
    taxAmount = (subtotal * taxRate) / 100;
  }

  taxAmount = Math.round(taxAmount * 100) / 100;

  return { taxRate, taxAmount, taxName, isInclusive };
};
