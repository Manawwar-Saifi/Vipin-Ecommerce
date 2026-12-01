import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createPaymentIntentSchema, confirmPaymentSchema, idParamSchema } from './payment.validation.js';
import { codAdvanceIntentSchema, codAdvanceConfirmSchema } from './payment.validation.js';
import * as ctrl from './payment.controller.js';

const router = Router();

router.use(auth);

// Customer
router.post('/create-intent', validate(createPaymentIntentSchema), ctrl.createPaymentIntent);
router.post('/confirm', validate(confirmPaymentSchema), ctrl.confirmPayment);

// COD Advance
router.post('/cod-advance/create-intent', validate(codAdvanceIntentSchema), ctrl.createCODAdvanceIntent);
router.post('/cod-advance/confirm', validate(codAdvanceConfirmSchema), ctrl.confirmCODAdvance);

// Admin
router.get('/order/:id', hasPermission('order:view'), validate(idParamSchema), ctrl.getByOrder);

export default router;
