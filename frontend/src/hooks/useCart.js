import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as cartApi from '../api/cartApi';
import useAuthStore from '../store/authStore';
import useGuestCartStore from '../store/guestCartStore';

// ─── helpers ─────────────────────────────────────────────────────────────────

function guestCartShape(items) {
  const totalPrice = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  return { items, totalPrice, totalItems };
}

// ─── useCart ─────────────────────────────────────────────────────────────────

export function useCart() {
  const { isAuthenticated } = useAuthStore();
  const { items } = useGuestCartStore();

  const query = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.getCartApi().then((r) => r.data.data),
    enabled: isAuthenticated,
  });

  if (isAuthenticated) return query;

  return {
    data: guestCartShape(items),
    isLoading: false,
    isError: false,
  };
}

// ─── useAddToCart ─────────────────────────────────────────────────────────────

export function useAddToCart() {
  const { isAuthenticated } = useAuthStore();
  const guestCart = useGuestCartStore();
  const qc = useQueryClient();

  const serverMutation = useMutation({
    // Callers pass `productId`; the backend contract is `{ product, variant, quantity }`.
    mutationFn: ({ productId, product, variant, quantity }) =>
      cartApi.addToCartApi({ product: productId ?? product?._id, variant, quantity }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Added to cart');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  if (isAuthenticated) return serverMutation;

  const guestAdd = (vars = {}) => {
    // Accept both caller shapes: `{ product, variantId }` and `{ product, variant }`
    const { product, quantity = 1 } = vars;
    const variantId = vars.variantId ?? vars.variant ?? null;
    if (!product?._id) {
      toast.error('Failed to add');
      return;
    }
    guestCart.addItem(product, variantId, quantity);
    toast.success('Added to cart');
  };

  return {
    mutate: (vars) => { guestAdd(vars); },
    mutateAsync: async (vars) => { guestAdd(vars); },
    isPending: false,
    isError: false,
    isSuccess: false,
  };
}

// ─── useUpdateQuantity ────────────────────────────────────────────────────────

export function useUpdateQuantity() {
  const { isAuthenticated } = useAuthStore();
  const guestCart = useGuestCartStore();
  const qc = useQueryClient();

  const serverMutation = useMutation({
    mutationFn: ({ itemId, quantity }) => cartApi.updateQuantityApi(itemId, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  });

  if (isAuthenticated) return serverMutation;

  return {
    mutate: ({ itemId, quantity }) => guestCart.updateQuantity(itemId, quantity),
    mutateAsync: async ({ itemId, quantity }) => guestCart.updateQuantity(itemId, quantity),
    isPending: false,
  };
}

// ─── useRemoveItem ────────────────────────────────────────────────────────────

export function useRemoveItem() {
  const { isAuthenticated } = useAuthStore();
  const guestCart = useGuestCartStore();
  const qc = useQueryClient();

  const serverMutation = useMutation({
    mutationFn: cartApi.removeItemApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Item removed');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Remove failed'),
  });

  if (isAuthenticated) return serverMutation;

  return {
    mutate: (itemId) => {
      guestCart.removeItem(itemId);
      toast.success('Item removed');
    },
    mutateAsync: async (itemId) => guestCart.removeItem(itemId),
    isPending: false,
  };
}

// ─── useClearCart ─────────────────────────────────────────────────────────────

export function useClearCart() {
  const { isAuthenticated } = useAuthStore();
  const guestCart = useGuestCartStore();
  const qc = useQueryClient();

  const serverMutation = useMutation({
    mutationFn: cartApi.clearCartApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Cart cleared');
    },
  });

  if (isAuthenticated) return serverMutation;

  return {
    mutate: () => {
      guestCart.clearCart();
      toast.success('Cart cleared');
    },
    mutateAsync: async () => guestCart.clearCart(),
    isPending: false,
  };
}
