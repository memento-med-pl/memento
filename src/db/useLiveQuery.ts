import { useCallback, useEffect, useRef, useState } from 'react';

import { subscribe } from './events';

/**
 * Odczytuje dane z magazynu i odświeża je po każdej zmianie.
 * `deps` – jak w useEffect: zmiana powoduje ponowny odczyt.
 */
export function useLiveQuery<T>(
  query: () => T | Promise<T>,
  deps: unknown[] = [],
): { data: T | undefined; loading: boolean; reload: () => void } {
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const queryRef = useRef(query);
  queryRef.current = query;
  const runId = useRef(0);

  const reload = useCallback(() => {
    const id = ++runId.current;
    Promise.resolve(queryRef.current())
      .then((result) => {
        if (id === runId.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.warn('Błąd odczytu danych', e);
        if (id === runId.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
    return subscribe(reload);
  }, [reload]);

  return { data, loading, reload };
}
