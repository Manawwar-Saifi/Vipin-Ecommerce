import { z } from 'zod';

export const createPageSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).min(2).max(200),
    slug: z.string().max(250).optional().default(''),
    content: z.string().optional().default(''),
    metaTitle: z.string().max(70).optional().default(''),
    metaDescription: z.string().max(160).optional().default(''),
    isPublished: z.boolean().optional().default(false),
    sortOrder: z.number().int().optional().default(0),
  }),
});

export const updatePageSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    slug: z.string().max(250).optional(),
    content: z.string().optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    isPublished: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: z.string() }) });
export const slugParamSchema = z.object({ params: z.object({ slug: z.string() }) });
