import { Router } from 'express';
import { z } from 'zod';
import auth from '../../middleware/auth.js';
import { hasPermission } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import ApiError from '../../utils/ApiError.js';
import Tax from './tax.model.js';

/**
 * Tax rates — admin CRUD (used by Admin → Tax).
 *
 * The rates are applied at checkout by tax.service.js#calculateTax:
 * a state-specific rule wins over the country-wide rule (state = '').
 *
 *   GET    /api/v1/tax        list all rates
 *   POST   /api/v1/tax        create
 *   PUT    /api/v1/tax/:id    update
 *   DELETE /api/v1/tax/:id    delete
 */

const taxBody = z.object({
  country: z.string().trim().min(2).max(60).default('India'),
  state: z.string().trim().max(60).optional().default(''),
  taxRate: z.number().min(0).max(100),
  taxName: z.string().trim().min(1).max(60).default('GST'),
  isInclusive: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

const idParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id') });

const createSchema = z.object({ body: taxBody });
const updateSchema = z.object({ params: idParams, body: taxBody.partial() });
const idSchema = z.object({ params: idParams });

const router = Router();
router.use(auth);

router.get(
  '/',
  hasPermission('settings:view'),
  asyncHandler(async (req, res) => {
    const rates = await Tax.find().sort({ country: 1, state: 1 });
    res.status(200).json(ApiResponse.ok(rates, 'Tax rates fetched'));
  })
);

router.post(
  '/',
  hasPermission('settings:edit'),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const rate = await Tax.create(req.body);
    res.status(201).json(ApiResponse.created(rate, 'Tax rate created'));
  })
);

router.put(
  '/:id',
  hasPermission('settings:edit'),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const rate = await Tax.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!rate) throw ApiError.notFound('Tax rate not found');
    res.status(200).json(ApiResponse.ok(rate, 'Tax rate updated'));
  })
);

router.delete(
  '/:id',
  hasPermission('settings:edit'),
  validate(idSchema),
  asyncHandler(async (req, res) => {
    const rate = await Tax.findByIdAndDelete(req.params.id);
    if (!rate) throw ApiError.notFound('Tax rate not found');
    res.status(200).json(ApiResponse.ok(null, 'Tax rate deleted'));
  })
);

export default router;
