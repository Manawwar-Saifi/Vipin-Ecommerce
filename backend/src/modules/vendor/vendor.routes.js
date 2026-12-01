import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { applyVendorSchema, updateVendorSchema, adminUpdateSchema, idParamSchema } from './vendor.validation.js';
import * as ctrl from './vendor.controller.js';

const router = Router();

// Public: view vendor store
router.get('/store/:slug', ctrl.getBySlug);

// Customer: apply as vendor
router.post('/apply', auth, validate(applyVendorSchema), ctrl.apply);

// Vendor: own profile
router.get('/me', auth, ctrl.getMyProfile);
router.put('/me', auth, validate(updateVendorSchema.omit ? updateVendorSchema : applyVendorSchema), ctrl.updateMyProfile);

// Admin
router.get('/', auth, hasPermission('vendor:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('vendor:view'), validate(idParamSchema), ctrl.getById);
router.put('/:id', auth, hasPermission('vendor:approve'), validate(adminUpdateSchema), ctrl.adminUpdate);

export default router;
