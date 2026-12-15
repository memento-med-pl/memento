// Wczytuje dane przed pokazaniem aplikacji (zastępuje SQLiteProvider).

import { useEffect, useState } from 'react';

import { createPersistence, requestPersistentStorage } from './persistence';
import { initStore } from './store';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    initStore(createPersistence()).finally(() => setReady(true));
    // Przeglądarka: poproś, żeby nie usuwała danych.
    requestPersistentStorage();
  }, []);
  return ready ? <>{children}</> : null;
}
