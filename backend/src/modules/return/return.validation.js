import { z } from 'zod';
import { RETURN_STATUS } from '../../constants/index.js';

export const requestReturnSchema = z.object({
  body: z.object({
    orderId: z.string({ required_error: 'Order ID is required' }),
    reason: z.string({ required_error: 'Reason is required' }).min(5).max(1000),
    items: z.array(z.object({
      product: z.string(),
      variant: z.string().nullable().optional(),
      quantity: z.number().int().min(1),
      reason: z.string().optional().default(''),
    })).min(1, 'At least one item is required'),
  }),
});

export const updateStatusSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    status: z.enum(Object.values(RETURN_STATUS)),
    note: z.string().max(500).optional().default(''),
    refundAmount: z.number().min(0).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});
