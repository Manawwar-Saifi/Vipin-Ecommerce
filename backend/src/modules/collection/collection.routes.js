import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createCollectionSchema, updateCollectionSchema, addProductSchema, idParamSchema, slugParamSchema } from './collection.validation.js';
import * as ctrl from './collection.controller.js';

const router = Router();

// Public
router.get('/', ctrl.getActive);
router.get('/slug/:slug', validate(slugParamSchema), ctrl.getBySlug);

// Admin
router.get('/all', auth, hasPermission('product:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('product:view'), validate(idParamSchema), ctrl.getById);
router.post('/', auth, hasPermission('product:create'), validate(createCollectionSchema), ctrl.create);
router.put('/:id', auth, hasPermission('product:edit'), validate(updateCollectionSchema), ctrl.update);
router.delete('/:id', auth, hasPermission('product:delete'), validate(idParamSchema), ctrl.remove);
router.post('/:id/products', auth, hasPermission('product:edit'), validate(addProductSchema), ctrl.addProduct);
router.delete('/:id/products/:productId', auth, hasPermission('product:edit'), ctrl.removeProduct);
router.post('/:id/sync', auth, hasPermission('product:edit'), validate(idParamSchema), ctrl.syncAuto);

export default router;
