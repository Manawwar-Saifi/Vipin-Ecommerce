import { z } from 'zod';

export const createTagSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(1).max(50).trim(),
    slug: z.string().max(200).trim().optional().default(''),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateTagSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(1).max(50).trim().optional(),
    slug: z.string().max(200).trim().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});
