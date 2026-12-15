// Zapis na telefonie (Expo Go): prosty magazyn klucz–wartość z expo-sqlite.

import Storage from 'expo-sqlite/kv-store';

import type { Persistence } from './persistence';

export type { Persistence };

const KEY = 'memento-app-data';

export function createPersistence(): Persistence {
  return {
    load: () => Storage.getItemAsync(KEY),
    save: (json) => Storage.setItemAsync(KEY, json),
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  return true;
}
