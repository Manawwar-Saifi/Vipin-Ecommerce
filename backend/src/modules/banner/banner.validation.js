import { z } from 'zod';
import { BANNER_POSITION } from '../../constants/index.js';

export const createBannerSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).min(2).max(200),
    link: z.string().optional().default(''),
    // Image URL from POST /uploads/image (a multipart `image` file also works)
    image: z.string().url().or(z.literal('')).optional(),
    position: z.enum(Object.values(BANNER_POSITION)),
    startDate: z.string().datetime().nullable().optional().default(null),
    endDate: z.string().datetime().nullable().optional().default(null),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().int().optional().default(0),
  }),
});

export const updateBannerSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    link: z.string().optional(),
    image: z.string().url().or(z.literal('')).optional(),
    position: z.enum(Object.values(BANNER_POSITION)).optional(),
    startDate: z.string().datetime().nullable().optional(),
    endDate: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: z.string() }) });
