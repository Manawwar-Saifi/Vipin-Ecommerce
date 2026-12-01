import { z } from 'zod';

export const createPaymentIntentSchema = z.object({
  body: z.object({
    orderId: z.string({ required_error: 'Order ID is required' }),
  }),
});

export const confirmPaymentSchema = z.object({
  body: z
    .object({
      orderId: z.string({ required_error: 'Order ID is required' }),
      method: z.enum(['stripe', 'razorpay']),
      // Razorpay
      razorpayOrderId: z.string().optional(),
      razorpayPaymentId: z.string().optional(),
      razorpaySignature: z.string().optional(),
      // Stripe
      stripeIntentId: z.string().optional(),
    })
    .refine(
      (b) =>
        (b.method === 'razorpay' && b.razorpayOrderId && b.razorpayPaymentId && b.razorpaySignature) ||
        (b.method === 'stripe' && b.stripeIntentId),
      { message: 'Provide gateway-specific fields for the chosen method' }
    ),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string() }),
});

// ── COD Advance ───────────────────────────────────────────────────────
export const codAdvanceIntentSchema = z.object({
  body: z.object({
    orderId: z.string({ required_error: 'Order ID is required' }),
  }),
});

export const codAdvanceConfirmSchema = z.object({
  body: z.object({
    orderId: z.string({ required_error: 'Order ID is required' }),
    razorpayOrderId: z.string({ required_error: 'Razorpay order ID is required' }),
    razorpayPaymentId: z.string({ required_error: 'Razorpay payment ID is required' }),
    razorpaySignature: z.string({ required_error: 'Razorpay signature is required' }),
  }),
});
