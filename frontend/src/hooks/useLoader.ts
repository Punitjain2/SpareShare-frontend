import {useCallback, useEffect, useRef, useState} from 'react';

/* ============================================================
   useLoader

   Loads data when a screen mounts and, optionally, keeps polling.

   - `data` keeps its last good value during a refresh, so screens
     do not flash back to a spinner every few seconds.
   - A failed poll leaves the old data on screen and reports the
     error. It does not clear what the user was reading.
   - Results that arrive after unmount, or after a newer request
     started, are dropped.
   ============================================================ */

type LoaderState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  reload: () => Promise<void>;
  setData: (value: T | null) => void;
};

export function useLoader<T>(
  load: () => Promise<T>,
  deps: ReadonlyArray<unknown>,
  pollMs?: number,
): LoaderState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const mounted = useRef(true);
  const sequence = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const run = useCallback(async (mode: 'initial' | 'manual' | 'poll') => {
    const ticket = ++sequence.current;

    if (mode === 'manual') {
      setRefreshing(true);
    }

    try {
      const result = await loadRef.current();
      if (mounted.current && ticket === sequence.current) {
        setData(result);
        setError(null);
      }
    } catch (err: any) {
      if (mounted.current && ticket === sequence.current) {
        setError(err?.message || 'Something went wrong.');
      }
    } finally {
      if (mounted.current && ticket === sequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    setLoading(true);
    run('initial');

    const timer = pollMs
      ? setInterval(() => {
          run('poll');
        }, pollMs)
      : null;

    return () => {
      mounted.current = false;
      if (timer) {
        clearInterval(timer);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, pollMs]);

  const reload = useCallback(() => run('manual'), [run]);

  return {data, error, loading, refreshing, reload, setData};
}
