import { z } from 'zod';
import { SHIPPING_CLASS } from '../../constants/index.js';

export const createShippingSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2).max(100),
    type: z.enum(Object.values(SHIPPING_CLASS)),
    description: z.string().optional().default(''),
    baseRate: z.number({ required_error: 'Base rate is required' }).min(0),
    perKgRate: z.number().min(0).optional().default(0),
    freeAbove: z.number().min(0).optional().default(0),
    estimatedDays: z.object({
      min: z.number().int().min(1).optional().default(3),
      max: z.number().int().min(1).optional().default(7),
    }).optional(),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateShippingSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    description: z.string().optional(),
    baseRate: z.number().min(0).optional(),
    perKgRate: z.number().min(0).optional(),
    freeAbove: z.number().min(0).optional(),
    estimatedDays: z.object({
      min: z.number().int().min(1).optional(),
      max: z.number().int().min(1).optional(),
    }).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});
