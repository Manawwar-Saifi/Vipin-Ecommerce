import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createPageSchema, updatePageSchema, idParamSchema, slugParamSchema } from './page.validation.js';
import * as ctrl from './page.controller.js';

const router = Router();

// Public
router.get('/', ctrl.getPublished);
router.get('/slug/:slug', validate(slugParamSchema), ctrl.getBySlug);

// Admin
router.get('/all', auth, hasPermission('page:view'), ctrl.getAll);
router.get('/:id', auth, hasPermission('page:view'), validate(idParamSchema), ctrl.getById);
router.post('/', auth, hasPermission('page:create'), validate(createPageSchema), ctrl.create);
router.put('/:id', auth, hasPermission('page:edit'), validate(updatePageSchema), ctrl.update);
router.delete('/:id', auth, hasPermission('page:delete'), validate(idParamSchema), ctrl.remove);

export default router;
