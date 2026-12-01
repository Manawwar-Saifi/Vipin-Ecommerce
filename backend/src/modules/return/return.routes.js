import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { requestReturnSchema, updateStatusSchema, idParamSchema } from './return.validation.js';
import * as ctrl from './return.controller.js';

const router = Router();

router.use(auth);

// Customer
router.post('/', validate(requestReturnSchema), ctrl.requestReturn);
router.get('/my', ctrl.getMyReturns);

// Admin
router.get('/', hasPermission('return:view'), ctrl.getAll);
router.get('/:id', hasPermission('return:view'), validate(idParamSchema), ctrl.getById);
router.put('/:id/status', hasPermission('return:manage'), validate(updateStatusSchema), ctrl.updateStatus);

export default router;
