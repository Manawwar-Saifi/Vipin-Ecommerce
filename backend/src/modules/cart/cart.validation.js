import { z } from 'zod';

export const addToCartSchema = z.object({
  body: z.object({
    product: z.string({ required_error: 'Product ID is required' }),
    variant: z.string().nullable().optional().default(null),
    quantity: z.number().int().min(1).optional().default(1),
  }),
});

export const updateQuantitySchema = z.object({
  params: z.object({ itemId: z.string() }),
  body: z.object({
    quantity: z.number({ required_error: 'Quantity is required' }).int().min(1),
  }),
});

export const removeItemSchema = z.object({
  params: z.object({ itemId: z.string() }),
});

// Merge guest cart on login
export const mergeCartSchema = z.object({
  body: z.object({
    items: z.array(z.object({
      product: z.string(),
      variant: z.string().nullable().optional().default(null),
      quantity: z.number().int().min(1),
    })).min(1),
  }),
});
