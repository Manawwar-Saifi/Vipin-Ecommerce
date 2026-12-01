import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import {
  createProductSchema,
  updateProductSchema,
  addVariantSchema,
  updateVariantSchema,
  bulkUpdateVariantsSchema,
  idParamSchema,
  slugParamSchema,
  variantIdParamSchema,
} from './product.validation.js';
import * as ctrl from './product.controller.js';

const router = Router();

/**
 * Product routes — /api/v1/products
 *
 * Public:   browse, search, featured, deals, by slug
 * Admin:    full CRUD, variant management, image management
 */

// ── Public (active products only) ───────────────────────────────────
router.get('/', ctrl.getActive);
router.get('/featured', ctrl.getFeatured);
router.get('/new-arrivals', ctrl.getNewArrivals);
router.get('/best-sellers', ctrl.getBestSellers);
router.get('/deals', ctrl.getDeals);
router.get('/suggestions', ctrl.getSuggestions);
router.get('/slug/:slug', validate(slugParamSchema), ctrl.getBySlug);
router.get('/:id', validate(idParamSchema), ctrl.getById);
router.get('/:id/related', validate(idParamSchema), ctrl.getRelated);

// ── Admin: Product CRUD ─────────────────────────────────────────────
router.get('/admin/all',
  auth, hasPermission('product:view'),
  ctrl.getAll
);
router.post('/',
  auth, hasPermission('product:create'),
  validate(createProductSchema),
  ctrl.create
);
router.put('/:id',
  auth, hasPermission('product:edit'),
  validate(updateProductSchema),
  ctrl.update
);
router.delete('/:id',
  auth, hasPermission('product:delete'),
  validate(idParamSchema),
  ctrl.remove
);
router.delete('/:id/permanent',
  auth, hasPermission('product:delete'),
  validate(idParamSchema),
  ctrl.hardDelete
);
router.put('/:id/featured',
  auth, hasPermission('product:edit'),
  validate(idParamSchema),
  ctrl.toggleFeatured
);

// ── Admin: Images ───────────────────────────────────────────────────
router.post('/:id/images',
  auth, hasPermission('product:edit'),
  upload.array('images', 10),
  ctrl.addImages
);
router.delete('/:id/images/:imageId',
  auth, hasPermission('product:edit'),
  ctrl.removeImage
);
router.put('/:id/images/reorder',
  auth, hasPermission('product:edit'),
  ctrl.reorderImages
);

// ── Admin: Variants ─────────────────────────────────────────────────
router.post('/:id/variants',
  auth, hasPermission('product:edit'),
  validate(addVariantSchema),
  ctrl.addVariant
);
router.put('/:id/variants/bulk',
  auth, hasPermission('product:edit'),
  validate(bulkUpdateVariantsSchema),
  ctrl.bulkUpdateVariants
);
router.put('/:id/variants/:variantId',
  auth, hasPermission('product:edit'),
  validate(updateVariantSchema),
  ctrl.updateVariant
);
router.delete('/:id/variants/:variantId',
  auth, hasPermission('product:edit'),
  validate(variantIdParamSchema),
  ctrl.removeVariant
);

export default router;
