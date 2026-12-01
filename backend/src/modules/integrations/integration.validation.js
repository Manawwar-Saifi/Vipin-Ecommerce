import { z } from 'zod';

export const saveIntegrationSchema = z.object({
  params: z.object({ providerId: z.string().min(1) }),
  body: z.object({
    enabled: z.boolean().optional().default(true),
    creds: z.record(z.any()).optional().default({}),
  }),
});

export const providerIdParamSchema = z.object({
  params: z.object({ providerId: z.string().min(1) }),
});

export const testIntegrationSchema = z.object({
  params: z.object({ providerId: z.string().min(1) }),
  body: z
    .object({
      creds: z.record(z.any()).optional(),
    })
    .optional()
    .default({}),
});
