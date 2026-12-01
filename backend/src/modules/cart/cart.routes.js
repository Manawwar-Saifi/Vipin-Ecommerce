import { Router } from 'express';
import auth from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import { addToCartSchema, updateQuantitySchema, removeItemSchema, mergeCartSchema } from './cart.validation.js';
import * as ctrl from './cart.controller.js';

const router = Router();

/**
 * Cart routes — /api/v1/cart (all require auth)
 */

router.use(auth);

router.get('/', ctrl.getCart);
router.post('/add', validate(addToCartSchema), ctrl.addToCart);
router.put('/items/:itemId', validate(updateQuantitySchema), ctrl.updateQuantity);
router.delete('/items/:itemId', validate(removeItemSchema), ctrl.removeItem);
router.delete('/clear', ctrl.clearCart);
router.post('/merge', validate(mergeCartSchema), ctrl.mergeGuestCart);
router.post('/validate', ctrl.validateCart);

export default router;
