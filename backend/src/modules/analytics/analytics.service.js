import * as analyticsRepo from './analytics.repository.js';

export const getOverview = (startDate, endDate) =>
  analyticsRepo.getOverview(startDate, endDate);

export const getSalesOverTime = (startDate, endDate, period) =>
  analyticsRepo.getSalesOverTime(startDate, endDate, period);

export const getOrderStatusBreakdown = (startDate, endDate) =>
  analyticsRepo.getOrderStatusBreakdown(startDate, endDate);

export const getTopProducts = (limit, startDate, endDate) =>
  analyticsRepo.getTopProducts(limit, startDate, endDate);

export const getTopCategories = (limit) =>
  analyticsRepo.getTopCategories(limit);

export const getCustomerGrowth = (startDate, endDate, period) =>
  analyticsRepo.getCustomerGrowth(startDate, endDate, period);

export const getRevenueByPaymentMethod = (startDate, endDate) =>
  analyticsRepo.getRevenueByPaymentMethod(startDate, endDate);
