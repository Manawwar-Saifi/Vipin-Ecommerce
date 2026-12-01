import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createShippingSchema, updateShippingSchema, idParamSchema } from './shipping.validation.js';
import * as ctrl from './shipping.controller.js';

const router = Router();

// Public
router.get('/', ctrl.getActive);

// Admin
router.get('/all', auth, hasPermission('settings:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('settings:view'), validate(idParamSchema), ctrl.getById);
router.post('/', auth, hasPermission('settings:edit'), validate(createShippingSchema), ctrl.create);
router.put('/:id', auth, hasPermission('settings:edit'), validate(updateShippingSchema), ctrl.update);
router.delete('/:id', auth, hasPermission('settings:edit'), validate(idParamSchema), ctrl.remove);

export default router;
