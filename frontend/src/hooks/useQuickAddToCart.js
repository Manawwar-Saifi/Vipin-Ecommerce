import { useAddToCart } from './useCart';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';

/**
 * Add-to-cart wrapper that auto-opens the cart drawer on success.
 *
 * Drop-in replacement for `useAddToCart()` callers. Same `.mutate()` and
 * `.mutateAsync()` shape; the only difference is that on success the cart
 * drawer slides in so the user immediately sees what they added.
 *
 * Handles both branches of `useAddToCart`:
 *  - Authenticated: real React Query mutation → opens drawer in onSuccess.
 *  - Guest: synchronous local store mutation → opens drawer immediately
 *    after the add, since guest adds can't fail.
 *
 * Usage:
 *   const addToCart = useQuickAddToCart();
 *   addToCart.mutate({ productId: id, variant: null, quantity: 1 });
 */
export default function useQuickAddToCart() {
  const { isAuthenticated } = useAuthStore();
  const base = useAddToCart();
  const openCart = useUIStore((s) => s.openCart);

  return {
    ...base,
    mutate: (vars, opts = {}) => {
      if (isAuthenticated) {
        base.mutate(vars, {
          ...opts,
          onSuccess: (...args) => {
            opts.onSuccess?.(...args);
            openCart();
          },
        });
      } else {
        base.mutate(vars);
        openCart();
      }
    },
    mutateAsync: async (vars, opts = {}) => {
      if (isAuthenticated) {
        const result = await base.mutateAsync(vars, opts);
        openCart();
        return result;
      }
      await base.mutateAsync(vars);
      openCart();
    },
  };
}
