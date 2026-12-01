import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as orderApi from '../api/orderApi';

export function useMyOrders(params) {
  return useQuery({
    queryKey: ['myOrders', params],
    queryFn: () => orderApi.getMyOrdersApi(params).then((r) => r.data.data),
  });
}

export function useMyOrder(orderNumber) {
  return useQuery({
    queryKey: ['myOrder', orderNumber],
    queryFn: () => orderApi.getMyOrderByNumberApi(orderNumber).then((r) => r.data.data),
    enabled: !!orderNumber,
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: orderApi.placeOrderApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['myOrders'] });
      toast.success('Order placed successfully!');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Order failed'),
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => orderApi.cancelOrderApi(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myOrders'] });
      toast.success('Order cancelled');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Cancel failed'),
  });
}
