import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import {
  createBrandSchema,
  updateBrandSchema,
  idParamSchema,
  slugParamSchema,
} from './brand.validation.js';
import * as ctrl from './brand.controller.js';

const router = Router();

/**
 * Brand routes — /api/v1/brands
 *
 * Public:  GET list, by id, by slug
 * Admin:   POST create, PUT update, DELETE remove
 */

// Public
router.get('/', ctrl.getAll);
router.get('/slug/:slug', validate(slugParamSchema), ctrl.getBySlug);
router.get('/:id', validate(idParamSchema), ctrl.getById);

// Admin
router.post('/',
  auth, hasPermission('category:create'),
  upload.single('logo'), validate(createBrandSchema),
  ctrl.create
);
router.put('/:id',
  auth, hasPermission('category:edit'),
  upload.single('logo'), validate(updateBrandSchema),
  ctrl.update
);
router.delete('/:id',
  auth, hasPermission('category:delete'),
  validate(idParamSchema),
  ctrl.remove
);

export default router;
