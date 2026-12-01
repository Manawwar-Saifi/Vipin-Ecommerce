import { z } from 'zod';

export const updateSettingsSchema = z.object({
  body: z.object({
    storeName: z.string().max(200).optional(),
    storeEmail: z.string().email().optional().or(z.literal('')),
    storePhone: z.string().max(20).optional(),
    currency: z.string().max(5).optional(),
    currencySymbol: z.string().max(5).optional(),
    timezone: z.string().max(50).optional(),
    defaultTaxRate: z.number().min(0).max(100).optional(),
    freeShippingThreshold: z.number().min(0).optional(),
    maintenanceMode: z.boolean().optional(),
    socialLinks: z.object({
      facebook: z.string().optional(),
      instagram: z.string().optional(),
      twitter: z.string().optional(),
      youtube: z.string().optional(),
    }).optional(),
    seoDefaults: z.object({
      metaTitle: z.string().max(70).optional(),
      metaDescription: z.string().max(160).optional(),
    }).optional(),
    footerText: z.string().max(1000).optional(),
    contactAddress: z.string().max(500).optional(),
    // COD Advance
    codAdvanceEnabled: z.boolean().optional(),
    codAdvanceAmount: z.number().min(0).optional(),
  }),
});
