import { z } from 'zod';
import { COUPON_TYPE } from '../../constants/index.js';

export const createCouponSchema = z.object({
  body: z.object({
    code: z.string({ required_error: 'Code is required' }).min(3).max(30).trim().toUpperCase(),
    description: z.string().max(200).optional().default(''),
    type: z.enum(Object.values(COUPON_TYPE), { required_error: 'Type is required' }),
    value: z.number({ required_error: 'Value is required' }).min(0),
    minOrderAmount: z.number().min(0).optional().default(0),
    maxDiscountAmount: z.number().min(0).nullable().optional().default(null),
    usageLimit: z.number().int().min(1).nullable().optional().default(null),
    usageLimitPerUser: z.number().int().min(1).optional().default(1),
    applicableTo: z.object({
      products: z.array(z.string()).optional().default([]),
      categories: z.array(z.string()).optional().default([]),
      minQuantity: z.number().int().min(0).optional().default(0),
    }).optional(),
    startsAt: z.string().datetime().nullable().optional().default(null),
    expiresAt: z.string().datetime().nullable().optional().default(null),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateCouponSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    description: z.string().max(200).optional(),
    type: z.enum(Object.values(COUPON_TYPE)).optional(),
    value: z.number().min(0).optional(),
    minOrderAmount: z.number().min(0).optional(),
    maxDiscountAmount: z.number().min(0).nullable().optional(),
    usageLimit: z.number().int().min(1).nullable().optional(),
    usageLimitPerUser: z.number().int().min(1).optional(),
    applicableTo: z.object({
      products: z.array(z.string()).optional(),
      categories: z.array(z.string()).optional(),
      minQuantity: z.number().int().min(0).optional(),
    }).optional(),
    startsAt: z.string().datetime().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z.string({ required_error: 'Coupon code is required' }).trim().toUpperCase(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});
