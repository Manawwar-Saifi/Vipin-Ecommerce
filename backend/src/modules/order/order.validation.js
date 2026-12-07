import { z } from 'zod';
import { ORDER_STATUS, PAYMENT_METHOD } from '../../constants/index.js';

const addressObj = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(5),
  addressLine1: z.string().min(3),
  addressLine2: z.string().optional().default(''),
  city: z.string().min(2),
  state: z.string().min(2),
  postalCode: z.string().min(3),
  country: z.string().min(2),
});

export const placeOrderSchema = z.object({
  body: z.object({
    shippingAddress: addressObj,
    billingAddress: addressObj.optional(),
    shippingMethod: z.string().optional().default('standard'),
    paymentMethod: z.enum(Object.values(PAYMENT_METHOD)),
    couponCode: z.string().optional().default(''),
    customerNote: z.string().max(500).optional().default(''),
  }),
});

export const updateStatusSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    status: z.enum(Object.values(ORDER_STATUS)),
    note: z.string().max(500).optional().default(''),
    trackingNumber: z.string().optional(),
    trackingUrl: z.string().optional(),
    estimatedDelivery: z.string().datetime().optional(),
  }),
});

export const cancelOrderSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    reason: z.string().min(3, 'Cancellation reason is required').max(500),
  }),
});

export const refundOrderSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    // rupees; leave out to refund everything still refundable
    amount: z.coerce.number().positive('Amount must be more than 0').max(10_000_000).optional(),
    reason: z.string().trim().min(3, 'Give a reason for the refund').max(300),
  }),
});

export const addNoteSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    note: z.string({ required_error: 'Note is required' }).min(1).max(500),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

export const orderNumberParamSchema = z.object({
  params: z.object({ orderNumber: z.string() }),
});

export const addTrackingEventSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    status: z.string({ required_error: 'Status is required' }).min(1),
    description: z.string().optional().default(''),
    location: z.string().optional().default(''),
    source: z.enum(['manual', 'carrier']).default('manual').optional(),
    carrier: z.string().optional().default(''),
    trackingId: z.string().optional().default(''),
  }),
});
