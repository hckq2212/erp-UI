import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

// Keep the applied search in the authenticated layout while list routes unmount.
export function useListSearchState(listKey, initialFilters) {
  const listSearches = useOutletContext();
  const [state, setState] = useState(() => {
    const search = listSearches.get(listKey) ?? '';
    return initialFilters ? { ...initialFilters, search } : search;
  });
  const search = typeof state === 'string' ? state : state.search;

  useEffect(() => {
    if (search) {
      listSearches.set(listKey, search);
    } else {
      listSearches.delete(listKey);
    }
  }, [listKey, listSearches, search]);

  return [state, setState];
}
