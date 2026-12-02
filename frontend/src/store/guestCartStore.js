import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useGuestCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, variantId = null, quantity = 1) => {
        set((state) => {
          const variant = product.variants?.find((v) => v._id === variantId) ?? null;
          // Products/variants store regularPrice + optional salePrice (no `price` field)
          const priceOf = (p) =>
            p ? p.effectivePrice ?? p.salePrice ?? p.regularPrice ?? p.price ?? null : null;
          const price = priceOf(variant) ?? priceOf(product) ?? 0;
          const existing = state.items.find(
            (i) => i.product._id === product._id && i.variantId === variantId
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i._id === existing._id ? { ...i, quantity: i.quantity + quantity } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                _id: `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                product: {
                  _id: product._id,
                  name: product.name,
                  slug: product.slug,
                  images: product.images,
                  price,
                },
                variantId,
                variant: variant ? { _id: variant._id, name: variant.name } : null,
                price,
                quantity,
              },
            ],
          };
        });
      },

      updateQuantity: (itemId, quantity) => {
        if (quantity < 1) {
          get().removeItem(itemId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i._id === itemId ? { ...i, quantity } : i
          ),
        }));
      },

      removeItem: (itemId) =>
        set((state) => ({ items: state.items.filter((i) => i._id !== itemId) })),

      clearCart: () => set({ items: [] }),
    }),
    { name: 'budswiser-guest-cart' }
  )
);

export default useGuestCartStore;
