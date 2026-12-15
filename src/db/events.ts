// Minimalny „event bus”: po każdym zapisie repozytoria wołają notifyChange(),
// a hook useLiveQuery odświeża dane na otwartych ekranach.

type Listener = () => void;
const listeners = new Set<Listener>();

export function notifyChange(): void {
  listeners.forEach((l) => l());
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
