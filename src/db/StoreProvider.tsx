// Wczytuje dane przed pokazaniem aplikacji (zastępuje SQLiteProvider).

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';

import { createPersistence, requestPersistentStorage } from './persistence';
import { initStore, storeLoadFailed } from './store';

type State = 'loading' | 'ready' | 'failed';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>('loading');

  function load() {
    setState('loading');
    initStore(createPersistence()).finally(() => setState(storeLoadFailed() ? 'failed' : 'ready'));
  }

  useEffect(() => {
    load();
    // Przeglądarka: poproś, żeby nie usuwała danych.
    requestPersistentStorage();
  }, []);

  if (state === 'ready') return <>{children}</>;
  if (state === 'loading') return null;
  // Odczyt się nie udał – dane są bezpieczne (nic nie zapisujemy), ale trzeba spróbować jeszcze raz.
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-canvas px-8 dark:bg-canvas-dark">
      <AppText variant="section" className="text-center">
        Nie udało się wczytać danych
      </AppText>
      <AppText tone="muted" className="text-center">
        Twoje dane są bezpieczne. Spróbuj jeszcze raz, a jeśli nie pomoże – zamknij aplikację i otwórz ją ponownie.
      </AppText>
      <Button label="Spróbuj ponownie" icon="refresh" onPress={load} />
    </View>
  );
}
