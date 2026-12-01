import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as analyticsService from './analytics.service.js';

export const getOverview = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const data = await analyticsService.getOverview(startDate, endDate);
  res.status(200).json(ApiResponse.ok(data, 'Overview stats'));
});

export const getSales = asyncHandler(async (req, res) => {
  const { startDate, endDate, period } = req.query;
  const data = await analyticsService.getSalesOverTime(startDate, endDate, period);
  res.status(200).json(ApiResponse.ok(data, 'Sales data'));
});

export const getOrderStatus = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const data = await analyticsService.getOrderStatusBreakdown(startDate, endDate);
  res.status(200).json(ApiResponse.ok(data, 'Order status breakdown'));
});

export const getTopProducts = asyncHandler(async (req, res) => {
  const { startDate, endDate, limit } = req.query;
  const data = await analyticsService.getTopProducts(parseInt(limit) || 10, startDate, endDate);
  res.status(200).json(ApiResponse.ok(data, 'Top products'));
});

export const getTopCategories = asyncHandler(async (req, res) => {
  const data = await analyticsService.getTopCategories(parseInt(req.query.limit) || 10);
  res.status(200).json(ApiResponse.ok(data, 'Top categories'));
});

export const getCustomerGrowth = asyncHandler(async (req, res) => {
  const { startDate, endDate, period } = req.query;
  const data = await analyticsService.getCustomerGrowth(startDate, endDate, period);
  res.status(200).json(ApiResponse.ok(data, 'Customer growth'));
});

export const getRevenueByPaymentMethod = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const data = await analyticsService.getRevenueByPaymentMethod(startDate, endDate);
  res.status(200).json(ApiResponse.ok(data, 'Revenue by payment method'));
});
