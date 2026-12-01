import { z } from 'zod';
import { PRODUCT_STATUS, PRODUCT_TYPE, DISCOUNT_TYPE } from '../../constants/index.js';

const imageObj = z.object({
  url: z.string(),
  publicId: z.string().optional().default(''),
  alt: z.string().optional().default(''),
  sortOrder: z.number().int().optional().default(0),
});

const attributeObj = z.object({
  key: z.string().min(1),
  value: z.string().min(1),
});

const variantObj = z.object({
  _id: z.string().optional(),
  name: z.string().optional().default(''),
  sku: z.string().optional().default(''),
  barcode: z.string().optional().default(''),
  attributes: z.array(attributeObj).optional().default([]),
  regularPrice: z.number().min(0),
  salePrice: z.number().min(0).nullable().optional().default(null),
  costPrice: z.number().min(0).nullable().optional().default(null),
  stock: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(10),
  images: z.array(imageObj).optional().default([]),
  weight: z.number().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

// ── Create Product ──────────────────────────────────────────────────
export const createProductSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2).max(200).trim(),
    slug: z.string().max(250).trim().optional().default(''),
    description: z.string().optional().default(''),
    shortDescription: z.string().max(500).optional().default(''),

    regularPrice: z.number({ required_error: 'Price is required' }).min(0),
    salePrice: z.number().min(0).nullable().optional().default(null),
    costPrice: z.number().min(0).nullable().optional().default(null),
    discount: z.object({
      type: z.enum(Object.values(DISCOUNT_TYPE)).optional(),
      value: z.number().min(0).optional().default(0),
      startDate: z.string().datetime().nullable().optional().default(null),
      endDate: z.string().datetime().nullable().optional().default(null),
    }).optional(),
    taxable: z.boolean().optional().default(true),
    taxClass: z.string().optional().default('standard'),

    category: z.string().optional(),
    brand: z.string().optional(),
    tags: z.array(z.string().trim()).optional().default([]),

    sku: z.string().max(100).trim().optional().default(''),
    barcode: z.string().optional().default(''),
    stock: z.number().int().min(0).optional().default(0),
    lowStockThreshold: z.number().int().min(0).optional().default(10),
    trackInventory: z.boolean().optional().default(true),
    allowBackorder: z.boolean().optional().default(false),

    isPhysical: z.boolean().optional().default(true),
    weight: z.number().min(0).optional().default(0),
    weightUnit: z.enum(['kg', 'g', 'lb', 'oz']).optional().default('kg'),
    dimensions: z.object({
      length: z.number().min(0).optional().default(0),
      width: z.number().min(0).optional().default(0),
      height: z.number().min(0).optional().default(0),
      unit: z.enum(['cm', 'in']).optional().default('cm'),
    }).optional(),
    shippingClass: z.string().optional().default('standard'),

    hasVariants: z.boolean().optional().default(false),
    variantAttributes: z.array(z.string()).optional().default([]),
    variants: z.array(variantObj).optional().default([]),

    metaTitle: z.string().max(70).optional().default(''),
    metaDescription: z.string().max(160).optional().default(''),
    metaKeywords: z.array(z.string()).optional().default([]),

    status: z.enum(Object.values(PRODUCT_STATUS)).optional().default(PRODUCT_STATUS.DRAFT),
    isFeatured: z.boolean().optional().default(false),
    type: z.enum(Object.values(PRODUCT_TYPE)).optional().default(PRODUCT_TYPE.SIMPLE),
  }),
});

// ── Update Product ──────────────────────────────────────────────────
export const updateProductSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    name: z.string().min(2).max(200).trim().optional(),
    slug: z.string().max(250).trim().optional(),
    description: z.string().optional(),
    shortDescription: z.string().max(500).optional(),
    regularPrice: z.number().min(0).optional(),
    salePrice: z.number().min(0).nullable().optional(),
    costPrice: z.number().min(0).nullable().optional(),
    discount: z.object({
      type: z.enum(Object.values(DISCOUNT_TYPE)).optional(),
      value: z.number().min(0).optional(),
      startDate: z.string().datetime().nullable().optional(),
      endDate: z.string().datetime().nullable().optional(),
    }).optional(),
    taxable: z.boolean().optional(),
    taxClass: z.string().optional(),
    category: z.string().nullable().optional(),
    brand: z.string().nullable().optional(),
    tags: z.array(z.string().trim()).optional(),
    sku: z.string().max(100).trim().optional(),
    barcode: z.string().optional(),
    stock: z.number().int().min(0).optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    trackInventory: z.boolean().optional(),
    allowBackorder: z.boolean().optional(),
    isPhysical: z.boolean().optional(),
    weight: z.number().min(0).optional(),
    weightUnit: z.enum(['kg', 'g', 'lb', 'oz']).optional(),
    dimensions: z.object({
      length: z.number().min(0).optional(),
      width: z.number().min(0).optional(),
      height: z.number().min(0).optional(),
      unit: z.enum(['cm', 'in']).optional(),
    }).optional(),
    shippingClass: z.string().optional(),
    hasVariants: z.boolean().optional(),
    variantAttributes: z.array(z.string()).optional(),
    variants: z.array(variantObj).optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    metaKeywords: z.array(z.string()).optional(),
    status: z.enum(Object.values(PRODUCT_STATUS)).optional(),
    isFeatured: z.boolean().optional(),
    type: z.enum(Object.values(PRODUCT_TYPE)).optional(),
  }),
});

// ── Variant CRUD ────────────────────────────────────────────────────
export const addVariantSchema = z.object({
  params: z.object({ id: z.string() }),
  body: variantObj,
});

export const updateVariantSchema = z.object({
  params: z.object({ id: z.string(), variantId: z.string() }),
  body: variantObj.partial(),
});

export const bulkUpdateVariantsSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    variants: z.array(z.object({
      _id: z.string(),
      regularPrice: z.number().min(0).optional(),
      salePrice: z.number().min(0).nullable().optional(),
      stock: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
    })).min(1),
  }),
});

// ── Params ──────────────────────────────────────────────────────────
export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const slugParamSchema = z.object({
  params: z.object({ slug: z.string() }),
});

export const variantIdParamSchema = z.object({
  params: z.object({ id: z.string(), variantId: z.string() }),
});
