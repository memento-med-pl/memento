import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayISO } from '@/lib/dates';

/**
 * Dzisiejsza data (RRRR-MM-DD), która sama się zmienia o północy i po powrocie
 * do aplikacji (np. rano, gdy była w tle przez noc). Zmiana daty odświeża ekran,
 * więc „Jutro” staje się „Dziś”, a odliczanie się przesuwa.
 */
export function useToday(): string {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday((prev) => {
      const now = todayISO();
      return now === prev ? prev : now;
    });
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    const timer = setInterval(check, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}
