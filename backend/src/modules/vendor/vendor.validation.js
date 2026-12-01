import { z } from 'zod';

export const applyVendorSchema = z.object({
  body: z.object({
    storeName: z.string({ required_error: 'Store name is required' }).min(3).max(200),
    storeSlug: z.string().max(250).optional().default(''),
    description: z.string().max(1000).optional().default(''),
    bankDetails: z.object({
      accountHolder: z.string().optional().default(''),
      accountNumber: z.string().optional().default(''),
      ifscCode: z.string().optional().default(''),
      bankName: z.string().optional().default(''),
    }).optional(),
  }),
});

export const updateVendorSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    storeName: z.string().min(3).max(200).optional(),
    storeSlug: z.string().max(250).optional(),
    description: z.string().max(1000).optional(),
    bankDetails: z.object({
      accountHolder: z.string().optional(),
      accountNumber: z.string().optional(),
      ifscCode: z.string().optional(),
      bankName: z.string().optional(),
    }).optional(),
  }),
});

export const adminUpdateSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    status: z.enum(['approved', 'rejected', 'suspended']).optional(),
    commissionPercentage: z.number().min(0).max(100).optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: z.string() }) });
