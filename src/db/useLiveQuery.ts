import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { subscribe } from './events';

/**
 * Wczytuje dane z bazy i odświeża je po każdej zmianie (notifyChange).
 * `deps` – jak w useEffect: zmiana powoduje ponowne wczytanie.
 */
export function useLiveQuery<T>(
  query: (db: SQLiteDatabase) => Promise<T>,
  deps: unknown[] = [],
): { data: T | undefined; loading: boolean; reload: () => void } {
  const db = useSQLiteContext();
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const queryRef = useRef(query);
  queryRef.current = query;
  const runId = useRef(0);

  const reload = useCallback(() => {
    const id = ++runId.current;
    queryRef
      .current(db)
      .then((result) => {
        if (id === runId.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.warn('Błąd odczytu z bazy', e);
        if (id === runId.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, ...deps]);

  useEffect(() => {
    reload();
    return subscribe(reload);
  }, [reload]);

  return { data, loading, reload };
}
