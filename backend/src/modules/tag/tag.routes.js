import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import { createTagSchema, updateTagSchema, idParamSchema } from './tag.validation.js';
import * as ctrl from './tag.controller.js';

const router = Router();

/**
 * Tag routes — /api/v1/tags
 *
 * Public:  GET list, by id
 * Admin:   POST create, PUT update, DELETE remove
 */

// Public
router.get('/', ctrl.getAll);
router.get('/:id', validate(idParamSchema), ctrl.getById);

// Admin
router.post('/',
  auth, hasPermission('category:create'),
  validate(createTagSchema),
  ctrl.create
);
router.put('/:id',
  auth, hasPermission('category:edit'),
  validate(updateTagSchema),
  ctrl.update
);
router.delete('/:id',
  auth, hasPermission('category:delete'),
  validate(idParamSchema),
  ctrl.remove
);

export default router;
