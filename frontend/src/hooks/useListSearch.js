import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Search + pagination state for an admin list page.
 *
 * The search text lives in the URL (?search=…), so the top-bar search can
 * open a list already filtered, and a filtered list survives reload / back.
 *
 *   search          what the search box shows (updates on every keystroke)
 *   debouncedSearch what to send to the API (settles 300 ms after typing)
 *   Changing the search jumps back to the first page.
 */
export default function useListSearch(pageSize = 25) {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize });
  const [debouncedSearch, setDebouncedSearch] = useState(search.trim());

  // A new search starts from page 1 (adjusting state while rendering is
  // React's recommended way to reset state when an input changes)
  // (keyed on the debounced value so the page and the new search reach the
  // API together, in one request)
  const [prevSearch, setPrevSearch] = useState(debouncedSearch);
  if (debouncedSearch !== prevSearch) {
    setPrevSearch(debouncedSearch);
    setPaginationModel((m) => (m.page === 0 ? m : { ...m, page: 0 }));
  }

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const setSearch = useCallback((value) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set('search', value);
      else next.delete('search');
      return next;
    }, { replace: true });
  }, [setParams]);

  return { search, setSearch, debouncedSearch, paginationModel, setPaginationModel };
}
