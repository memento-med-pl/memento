// Zapis w przeglądarce: IndexedDB (jeden rekord z całym stanem aplikacji).
// Na telefonie (Expo Go) Metro wybiera zamiast tego persistence.native.ts.

export type Persistence = {
  load(): Promise<string | null>;
  save(json: string): Promise<void>;
};

const DB_NAME = 'memento';
const STORE = 'kv';
const KEY = 'app-data';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = op(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export function createPersistence(): Persistence {
  return {
    async load() {
      const v = await run<unknown>('readonly', (s) => s.get(KEY));
      return typeof v === 'string' ? v : null;
    },
    async save(json) {
      await run('readwrite', (s) => s.put(json, KEY));
    },
  };
}

/** Poproś przeglądarkę, żeby nie usuwała danych (Safari/Chrome mogą je czyścić przy braku miejsca). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
