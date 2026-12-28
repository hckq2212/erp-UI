import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

// Keep the applied state in the authenticated layout while list routes unmount.
export function useListSearchState(listKey, initialFilters) {
  return useListState(listKey, initialFilters ? 'filters' : 'search', initialFilters ?? '');
}

export function useListState(listKey, field, initialValue) {
  const listStates = useOutletContext();
  const [state, setState] = useState(() => {
    const saved = listKey ? listStates?.get(listKey) : undefined;
    return saved && Object.hasOwn(saved, field) ? saved[field] : initialValue;
  });

  useEffect(() => {
    if (!listKey || !listStates) return;
    listStates.set(listKey, { ...listStates.get(listKey), [field]: state });
  }, [field, listKey, listStates, state]);

  return [state, setState];
}

export function useClampListPage(page, totalPages, setPage) {
  useEffect(() => {
    if (!Number.isInteger(totalPages)) return;
    const lastPage = Math.max(1, totalPages);
    if (page > lastPage) setPage(lastPage);
  }, [page, setPage, totalPages]);
}
