import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    product: z.string({ required_error: 'Product ID is required' }),
    rating: z.number({ required_error: 'Rating is required' }).int().min(1).max(5),
    title: z.string().max(200).optional().default(''),
    comment: z.string().max(2000).optional().default(''),
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    rating: z.number().int().min(1).max(5).optional(),
    title: z.string().max(200).optional(),
    comment: z.string().max(2000).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const productIdParamSchema = z.object({
  params: z.object({ productId: z.string() }),
});
