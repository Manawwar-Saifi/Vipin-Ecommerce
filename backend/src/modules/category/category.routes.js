import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import {
  createCategorySchema,
  updateCategorySchema,
  idParamSchema,
  slugParamSchema,
} from './category.validation.js';
import * as ctrl from './category.controller.js';

const router = Router();

/**
 * Category routes — /api/v1/categories
 *
 * Public:  GET list, tree, by slug, children
 * Admin:   POST create, PUT update, DELETE remove
 */

// Public
router.get('/', ctrl.getAll);
router.get('/tree', ctrl.getTree);
router.get('/slug/:slug', validate(slugParamSchema), ctrl.getBySlug);
router.get('/:id', validate(idParamSchema), ctrl.getById);
router.get('/:id/children', validate(idParamSchema), ctrl.getChildren);

// Admin (permission-based)
router.post('/',
  auth, hasPermission('category:create'),
  upload.single('image'), validate(createCategorySchema),
  ctrl.create
);
router.put('/:id',
  auth, hasPermission('category:edit'),
  upload.single('image'), validate(updateCategorySchema),
  ctrl.update
);
router.delete('/:id',
  auth, hasPermission('category:delete'),
  validate(idParamSchema),
  ctrl.remove
);

export default router;
