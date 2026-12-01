import ApiError from '../../utils/ApiError.js';
import * as shippingRepo from './shipping.repository.js';

export const getAll = () => shippingRepo.findAll();
export const getActive = () => shippingRepo.findActive();

export const getById = async (id) => {
  const method = await shippingRepo.findById(id);
  if (!method) throw ApiError.notFound('Shipping method not found');
  return method;
};

export const create = (data) => shippingRepo.create(data);

export const update = async (id, data) => {
  const method = await shippingRepo.findById(id);
  if (!method) throw ApiError.notFound('Shipping method not found');
  return shippingRepo.update(id, data);
};

export const remove = async (id) => {
  const method = await shippingRepo.findById(id);
  if (!method) throw ApiError.notFound('Shipping method not found');
  return shippingRepo.remove(id);
};

/**
 * Calculate shipping cost for an order.
 * @param {string} shippingType - 'standard', 'express', 'overnight'
 * @param {number} orderSubtotal - Cart subtotal
 * @param {number} totalWeight - Total weight in kg
 * @param {string} country - Destination country
 * @param {boolean} freeShippingCoupon - Coupon makes shipping free
 */
export const calculateShipping = async (shippingType, orderSubtotal, totalWeight = 0, country = 'India', freeShippingCoupon = false) => {
  if (freeShippingCoupon) {
    return { cost: 0, method: shippingType, estimatedDays: { min: 3, max: 7 } };
  }

  const method = await shippingRepo.findByType(shippingType);
  if (!method || !method.isActive) {
    throw ApiError.badRequest(`Shipping method "${shippingType}" not available`);
  }

  // Free shipping if order exceeds threshold
  if (method.freeAbove > 0 && orderSubtotal >= method.freeAbove) {
    return { cost: 0, method: method.type, estimatedDays: method.estimatedDays };
  }

  let cost = method.baseRate;

  // Add per-kg charge
  if (method.perKgRate > 0 && totalWeight > 0) {
    cost += method.perKgRate * totalWeight;
  }

  // Add zone surcharge
  const zone = method.zones.find((z) => z.countries.includes(country));
  if (zone) {
    cost += zone.additionalRate;
  }

  return {
    cost: Math.round(cost * 100) / 100,
    method: method.type,
    estimatedDays: method.estimatedDays,
  };
};
