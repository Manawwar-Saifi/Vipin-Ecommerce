import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { updateSettingsSchema } from './settings.validation.js';
import * as ctrl from './settings.controller.js';

const router = Router();

// Public (storefront needs store name, currency, social links)
router.get('/', ctrl.get);

// Admin
router.put('/', auth, hasPermission('settings:edit'), validate(updateSettingsSchema), ctrl.update);

export default router;
