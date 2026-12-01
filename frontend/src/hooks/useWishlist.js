import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as wishlistApi from '../api/wishlistApi';
import useAuthStore from '../store/authStore';

export function useWishlist() {
  const { isAuthenticated } = useAuthStore();
  return useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.getWishlistApi().then((r) => r.data.data),
    enabled: isAuthenticated,
  });
}

export function useAddToWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wishlistApi.addToWishlistApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist'] }); toast.success('Added to wishlist'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useRemoveFromWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wishlistApi.removeFromWishlistApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist'] }); toast.success('Removed from wishlist'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useMoveToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wishlistApi.moveToCartApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Moved to cart');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });
}
