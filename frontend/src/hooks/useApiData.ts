"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Fetch-on-mount helper for page-local data (saved recipes, weekly nutrition, ...). */
export function useApiData<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // Only sets state after the request settles, so it's safe to call from an effect.
  const load = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    await load();
  }, [load]);

  /** reload shows the loading state; refetch updates silently in the background. */
  return { data, setData, error, loading, reload, refetch: load };
}
