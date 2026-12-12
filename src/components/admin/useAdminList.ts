import { useCallback, useEffect, useRef, useState } from 'react';

export interface AdminListResult<T> {
  items: T[];
  total: number;
}

export interface UseAdminListReturn<T, E> {
  items: T[];
  total: number;
  /** Extra fields returned by the RPC (summary / stats / trend). */
  extra: Partial<E>;
  loading: boolean;
  error: string | null;
  page: number;
  setPage: (page: number) => void;
  refresh: () => void;
}

/**
 * Small reusable data-fetching hook for paginated admin tables.
 *
 * `key` encodes the active search / filter combination: when it changes the
 * page resets to 1 automatically and the list refetches. `load` receives the
 * current limit + offset and must resolve to `{ items, total, ...extras }`.
 */
export function useAdminList<T, E extends AdminListResult<T>>(
  key: string,
  load: (limit: number, offset: number) => Promise<E>,
  pageSize = 20
): UseAdminListReturn<T, E> {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [extra, setExtra] = useState<Partial<E>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  // Page is stored per filter key, so changing filters starts a fresh list at
  // page 1 without an extra render/round-trip.
  const [pageByKey, setPageByKey] = useState<Record<string, number>>({});
  const page = pageByKey[key] ?? 1;

  const loadRef = useRef(load);
  loadRef.current = load;

  const setPage = useCallback(
    (p: number) => setPageByKey((m) => ({ ...m, [key]: p })),
    [key]
  );
  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const offset = (page - 1) * pageSize;
    loadRef
      .current(pageSize, offset)
      .then((res) => {
        if (!active) return;
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
        setExtra(res);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setItems([]);
        setTotal(0);
        setError(
          (e as { message?: string })?.message || 'Failed to load data. Please try again.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, page, pageSize, nonce]);

  return { items, total, extra, loading, error, page, setPage, refresh };
}

/** Debounce any rapidly-changing value (used for search inputs). */
export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
