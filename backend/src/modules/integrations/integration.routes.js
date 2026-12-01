import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import activityLogger from '../../middleware/activityLogger.js';
import * as ctrl from './integration.controller.js';
import {
  saveIntegrationSchema,
  providerIdParamSchema,
  testIntegrationSchema,
} from './integration.validation.js';

const router = Router();

// All integration routes are admin-only.
router.use(auth);

router.get('/', hasPermission('settings:view'), ctrl.list);
router.get(
  '/:providerId',
  hasPermission('settings:view'),
  validate(providerIdParamSchema),
  ctrl.getOne
);
router.put(
  '/:providerId',
  hasPermission('settings:edit'),
  validate(saveIntegrationSchema),
  activityLogger({ action: 'integration.update', entity: 'integration' }),
  ctrl.save
);
router.post(
  '/:providerId/test',
  hasPermission('settings:edit'),
  validate(testIntegrationSchema),
  activityLogger({ action: 'integration.test', entity: 'integration' }),
  ctrl.test
);

export default router;
