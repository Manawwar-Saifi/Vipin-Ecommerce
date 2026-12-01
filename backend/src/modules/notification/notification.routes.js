import { Router } from 'express';
import auth from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import { idParamSchema } from './notification.validation.js';
import * as ctrl from './notification.controller.js';

const router = Router();

router.use(auth);

router.get('/', ctrl.getMyNotifications);
router.get('/unread-count', ctrl.getUnreadCount);
router.put('/:id/read', validate(idParamSchema), ctrl.markAsRead);
router.put('/read-all', ctrl.markAllAsRead);
router.delete('/:id', validate(idParamSchema), ctrl.remove);

export default router;
