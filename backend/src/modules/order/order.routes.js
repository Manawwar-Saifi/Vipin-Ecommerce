import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import {
  placeOrderSchema,
  updateStatusSchema,
  cancelOrderSchema,
  refundOrderSchema,
  addNoteSchema,
  addTrackingEventSchema,
  idParamSchema,
  orderNumberParamSchema,
} from './order.validation.js';
import * as ctrl from './order.controller.js';

const router = Router();

router.use(auth);

// ── Customer ────────────────────────────────────────────────────────
router.post('/', validate(placeOrderSchema), ctrl.placeOrder);
router.get('/my', ctrl.getMyOrders);
router.get('/my/:orderNumber', validate(orderNumberParamSchema), ctrl.getMyOrderByNumber);
router.post('/:id/cancel', validate(cancelOrderSchema), ctrl.cancelOrder);

// ── Admin ───────────────────────────────────────────────────────────
router.get('/', hasPermission('order:view'), ctrl.getAllOrders);
router.get('/:id', hasPermission('order:view'), validate(idParamSchema), ctrl.getById);
router.put('/:id/status', hasPermission('order:edit'), validate(updateStatusSchema), ctrl.updateStatus);
router.post('/:id/admin-cancel', hasPermission('order:delete'), validate(cancelOrderSchema), ctrl.adminCancelOrder);
// Refund (part of) a paid order through the gateway — also retries a failed refund
router.post('/:id/refund', hasPermission('order:delete'), validate(refundOrderSchema), ctrl.refundOrder);
router.post('/:id/notes', hasPermission('order:edit'), validate(addNoteSchema), ctrl.addNote);
router.post('/:id/tracking', hasPermission('order:edit'), validate(addTrackingEventSchema), ctrl.addTrackingEvent);

export default router;
