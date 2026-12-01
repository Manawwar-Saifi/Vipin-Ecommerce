import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createReviewSchema, updateReviewSchema, idParamSchema, productIdParamSchema } from './review.validation.js';
import * as ctrl from './review.controller.js';

const router = Router();

// Public
router.get('/product/:productId', validate(productIdParamSchema), ctrl.getByProduct);

// Customer (auth)
router.get('/my', auth, ctrl.getMyReviews);
router.post('/', auth, validate(createReviewSchema), ctrl.create);
router.put('/:id', auth, validate(updateReviewSchema), ctrl.update);
router.delete('/:id', auth, validate(idParamSchema), ctrl.remove);
router.post('/:id/helpful', auth, validate(idParamSchema), ctrl.markHelpful);
router.post('/:id/report', auth, validate(idParamSchema), ctrl.report);

// Admin
router.get('/admin/all', auth, hasPermission('review:view'), ctrl.getAllForAdmin);
router.put('/:id/moderate', auth, hasPermission('review:moderate'), ctrl.moderate);
router.delete('/:id/admin', auth, hasPermission('review:moderate'), validate(idParamSchema), ctrl.adminDelete);

export default router;
