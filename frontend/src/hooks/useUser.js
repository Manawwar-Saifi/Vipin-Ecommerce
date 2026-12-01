import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import * as userApi from '../api/userApi';
import useAuthStore from '../store/authStore';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => userApi.getProfileApi().then((res) => res.data.data),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApi.updateProfileApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  });
}

export function useAddresses() {
  // Address book belongs to signed-in users; guests must not trigger the
  // 401 → /login redirect from the axios refresh interceptor.
  const { isAuthenticated } = useAuthStore();
  return useQuery({
    queryKey: ['addresses'],
    queryFn: () => userApi.getAddressesApi().then((res) => res.data.data),
    enabled: isAuthenticated,
  });
}

export function useAddAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApi.addAddressApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address added');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add address'),
  });
}

export function useUpdateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => userApi.updateAddressApi(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApi.deleteAddressApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApi.setDefaultAddressApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Default address set');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });
}
