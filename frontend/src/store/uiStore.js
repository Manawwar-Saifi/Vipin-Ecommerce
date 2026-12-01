import { create } from 'zustand';

/**
 * UI store (Zustand) — global UI state (cart drawer, etc.).
 *
 * Lifting cart-drawer state out of MainLayout means any component
 * (HomePage product cards, PDP "Add to Cart", Wishlist "Move to Cart")
 * can pop the drawer open simply by calling `openCart()`.
 *
 * Usage:
 *   const openCart = useUIStore((s) => s.openCart);
 *   openCart();  // drawer slides in
 */
const useUIStore = create((set) => ({
  cartOpen: false,
  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),
  toggleCart: () => set((state) => ({ cartOpen: !state.cartOpen })),
}));

export default useUIStore;
