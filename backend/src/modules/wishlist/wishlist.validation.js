import { z } from 'zod';

export const productIdSchema = z.object({
  body: z.object({
    product: z.string({ required_error: 'Product ID is required' }),
  }),
});

export const removeProductSchema = z.object({
  params: z.object({
    productId: z.string({ required_error: 'Product ID is required' }),
  }),
});
