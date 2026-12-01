import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import * as ctrl from './analytics.controller.js';

const router = Router();

// All analytics require auth + analytics:view permission
router.use(auth, hasPermission('analytics:view'));

router.get('/overview', ctrl.getOverview);
router.get('/sales', ctrl.getSales);
router.get('/orders', ctrl.getOrderStatus);
router.get('/top-products', ctrl.getTopProducts);
router.get('/top-categories', ctrl.getTopCategories);
router.get('/customers', ctrl.getCustomerGrowth);
router.get('/revenue-by-payment', ctrl.getRevenueByPaymentMethod);

export default router;
