import { useQuery } from '@tanstack/react-query';
import * as productApi from '../api/productApi';

export function useProducts(params, options = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productApi.getProductsApi(params).then((r) => r.data.data),
    placeholderData: (prev) => prev,
    ...options,
  });
}

export function useProductBySlug(slug) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => productApi.getProductBySlugApi(slug).then((r) => r.data.data),
    enabled: !!slug,
  });
}

export function useFeatured(limit) {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => productApi.getFeaturedApi(limit).then((r) => r.data.data),
  });
}

export function useNewArrivals(limit) {
  return useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: () => productApi.getNewArrivalsApi(limit).then((r) => r.data.data),
  });
}

export function useDeals(limit) {
  return useQuery({
    queryKey: ['products', 'deals'],
    queryFn: () => productApi.getDealsApi(limit).then((r) => r.data.data),
  });
}

export function useRelated(productId) {
  return useQuery({
    queryKey: ['products', 'related', productId],
    queryFn: () => productApi.getRelatedApi(productId).then((r) => r.data.data),
    enabled: !!productId,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: () => productApi.getCategoriesApi().then((r) => r.data.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: () => productApi.getBrandsApi().then((r) => r.data.data?.data || r.data.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useSearchSuggestions(q, options = {}) {
  return useQuery({
    queryKey: ['search-suggestions', q],
    queryFn: () =>
      productApi.getSearchSuggestionsApi(q).then((r) => r.data.data?.data || r.data.data),
    enabled: !!q && q.trim().length >= 2,
    staleTime: 1 * 60 * 1000,
    ...options,
  });
}
