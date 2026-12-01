import { QueryClient } from '@tanstack/react-query';

/**
 * React Query client — configured for the app.
 *
 * - Stale time: 30 seconds (refetch after this)
 * - Retry: 1 attempt on failure
 * - Refetch on window focus for fresh data
 */

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,          // 30 seconds
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export default queryClient;
