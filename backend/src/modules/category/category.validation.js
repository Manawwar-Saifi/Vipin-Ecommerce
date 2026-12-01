import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2).max(100).trim(),
    slug: z.string().max(200).trim().optional().default(''),
    description: z.string().max(500).trim().optional().default(''),
    parent: z.string().optional().nullable().default(null),
    icon: z.string().max(100).optional().default(''),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().int().optional().default(0),
    metaTitle: z.string().max(70).optional().default(''),
    metaDescription: z.string().max(160).optional().default(''),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(2).max(100).trim().optional(),
    slug: z.string().max(200).trim().optional(),
    description: z.string().max(500).trim().optional(),
    parent: z.string().optional().nullable(),
    icon: z.string().max(100).optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const slugParamSchema = z.object({
  params: z.object({ slug: z.string() }),
});
