import { z } from 'zod';

export const querySchema = z.object({
  query: z.object({
    user: z.string().optional(),
    action: z.string().optional(),
    entity: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
    sort: z.string().optional(),
  }).optional(),
});
