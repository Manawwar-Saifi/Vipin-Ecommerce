import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import { createBannerSchema, updateBannerSchema, idParamSchema } from './banner.validation.js';
import * as ctrl from './banner.controller.js';

const router = Router();

// Public
router.get('/', ctrl.getActive);

// Admin
router.get('/all', auth, hasPermission('banner:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('banner:view'), validate(idParamSchema), ctrl.getById);
router.post('/', auth, hasPermission('banner:create'), upload.single('image'), validate(createBannerSchema), ctrl.create);
router.put('/:id', auth, hasPermission('banner:edit'), upload.single('image'), validate(updateBannerSchema), ctrl.update);
router.delete('/:id', auth, hasPermission('banner:delete'), validate(idParamSchema), ctrl.remove);

export default router;
