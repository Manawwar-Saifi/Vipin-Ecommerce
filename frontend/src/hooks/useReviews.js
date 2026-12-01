import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as reviewApi from '../api/reviewApi';

export function useProductReviews(productId, params) {
  return useQuery({
    queryKey: ['reviews', productId, params],
    queryFn: () => reviewApi.getProductReviewsApi(productId, params).then((r) => r.data.data),
    enabled: !!productId,
  });
}

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reviewApi.createReviewApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews'] }); toast.success('Review submitted'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useMarkHelpful() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: reviewApi.markHelpfulApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}
