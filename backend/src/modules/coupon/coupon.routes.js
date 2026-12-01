import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  idParamSchema,
} from './coupon.validation.js';
import * as ctrl from './coupon.controller.js';

const router = Router();

/**
 * Coupon routes — /api/v1/coupons
 *
 * Customer: validate coupon against cart
 * Admin:    full CRUD
 */

// Customer: validate coupon
router.post('/validate', auth, validate(validateCouponSchema), ctrl.validateCoupon);

// Admin CRUD
router.get('/', auth, hasPermission('coupon:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('coupon:view'), validate(idParamSchema), ctrl.getById);
router.post('/', auth, hasPermission('coupon:create'), validate(createCouponSchema), ctrl.create);
router.put('/:id', auth, hasPermission('coupon:edit'), validate(updateCouponSchema), ctrl.update);
router.delete('/:id', auth, hasPermission('coupon:delete'), validate(idParamSchema), ctrl.remove);

export default router;
