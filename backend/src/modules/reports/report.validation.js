import { z } from 'zod';

export const generateReportSchema = z.object({
  body: z.object({
    type: z.enum(['orders', 'products', 'customers', 'coupons', 'inventory', 'sales']),
    format: z.enum(['csv', 'json']).default('csv').optional(),
    filters: z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      status: z.string().optional(),
      paymentMethod: z.string().optional(),
      category: z.string().optional(),
      role: z.string().optional(),
      isActive: z.string().optional(),
    }).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const listReportsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    type: z.string().optional(),
    sort: z.string().optional(),
  }),
});
