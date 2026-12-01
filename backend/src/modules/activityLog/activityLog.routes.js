import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import * as ctrl from './activityLog.controller.js';

const router = Router();

// Admin only
router.get('/', auth, hasPermission('activity_log:view'), ctrl.getAll);

export default router;
