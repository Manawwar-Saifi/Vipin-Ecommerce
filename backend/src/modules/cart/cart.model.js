import mongoose from 'mongoose';

/**
 * Cart schema — one cart per authenticated user.
 * Guest carts are handled client-side (localStorage via Zustand).
 * On login, guest cart merges into the DB cart.
 */

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variant: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: [cartItemSchema],

    // ── Abandonment tracking ─────────────────────────────────────
    // Bumped by the cart service on every mutation. The abandoned-cart
    // cron job uses this to find idle carts and send reminder emails.
    lastActivityAt: { type: Date, default: Date.now, index: true },
    abandoned: { type: Boolean, default: false },
    reminderSentAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Total price of all items in cart
cartSchema.virtual('totalPrice').get(function () {
  return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
});

// Total item count
cartSchema.virtual('totalItems').get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

const Cart = mongoose.model('Cart', cartSchema);

export default Cart;
