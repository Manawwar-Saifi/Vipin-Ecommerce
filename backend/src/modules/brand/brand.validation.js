import { z } from 'zod';

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2).max(100).trim(),
    slug: z.string().max(200).trim().optional().default(''),
    description: z.string().max(500).trim().optional().default(''),
    website: z.string().max(200).trim().optional().default(''),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(2).max(100).trim().optional(),
    slug: z.string().max(200).trim().optional(),
    description: z.string().max(500).trim().optional(),
    website: z.string().max(200).trim().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const slugParamSchema = z.object({
  params: z.object({ slug: z.string() }),
});
