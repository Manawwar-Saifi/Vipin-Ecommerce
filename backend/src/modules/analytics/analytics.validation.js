import { z } from 'zod';

export const dateRangeSchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    period: z.enum(['daily', 'weekly', 'monthly']).optional().default('daily'),
  }).optional(),
});
