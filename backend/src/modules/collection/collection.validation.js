import { z } from 'zod';

const ruleObj = z.object({
  field: z.string().min(1),
  operator: z.enum(['equals', 'contains', 'lt', 'gt', 'lte', 'gte', 'in', 'notEquals']),
  value: z.any(),
});

export const createCollectionSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2).max(200),
    slug: z.string().max(250).optional().default(''),
    description: z.string().max(500).optional().default(''),
    type: z.enum(['manual', 'auto']).optional().default('manual'),
    products: z.array(z.string()).optional().default([]),
    rules: z.array(ruleObj).optional().default([]),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().int().optional().default(0),
  }),
});

export const updateCollectionSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(2).max(200).optional(),
    slug: z.string().max(250).optional(),
    description: z.string().max(500).optional(),
    type: z.enum(['manual', 'auto']).optional(),
    products: z.array(z.string()).optional(),
    rules: z.array(ruleObj).optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  }),
});

export const addProductSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({ product: z.string({ required_error: 'Product ID is required' }) }),
});

export const idParamSchema = z.object({ params: z.object({ id: z.string() }) });
export const slugParamSchema = z.object({ params: z.object({ slug: z.string() }) });
