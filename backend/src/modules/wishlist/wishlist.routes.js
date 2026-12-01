import { Router } from 'express';
import auth from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import { productIdSchema, removeProductSchema } from './wishlist.validation.js';
import * as ctrl from './wishlist.controller.js';

const router = Router();

/**
 * Wishlist routes — /api/v1/wishlist (all require auth)
 */

router.use(auth);

router.get('/', ctrl.getWishlist);
router.post('/add', validate(productIdSchema), ctrl.addToWishlist);
router.delete('/:productId', validate(removeProductSchema), ctrl.removeFromWishlist);
router.post('/:productId/move-to-cart', validate(removeProductSchema), ctrl.moveToCart);

export default router;
