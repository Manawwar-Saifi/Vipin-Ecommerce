import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import {
  generateReportSchema,
  idParamSchema,
  listReportsSchema,
} from './report.validation.js';
import * as ctrl from './report.controller.js';

const router = Router();

// All report routes require auth + analytics:view permission
router.use(auth, hasPermission('analytics:view'));

router.post(
  '/generate',
  validate(generateReportSchema),
  ctrl.generate
);

router.get(
  '/',
  validate(listReportsSchema),
  ctrl.list
);

router.get(
  '/:id',
  validate(idParamSchema),
  ctrl.getOne
);

router.get(
  '/:id/download',
  validate(idParamSchema),
  ctrl.download
);

export default router;
