// Kanał reakcji Kostka: dowolny ekran może „zawołać” Kostka (np. po wpisaniu oceny),
// a dymek z Kostkiem na górze ekranu (KostekReactionToast) pokazuje się na kilka sekund.

import { useEffect, useState } from 'react';

import type { KostekReaction } from '@/lib/reactions';

export type ShownReaction = KostekReaction & { id: number };

let current: ShownReaction | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const queue: KostekReaction[] = [];
const listeners = new Set<(r: ShownReaction | null) => void>();

function emit() {
  for (const l of listeners) l(current);
}

/** Pokazuje reakcję od razu (zastępuje obecną). */
export function showReaction(r: KostekReaction): void {
  if (timer) clearTimeout(timer);
  current = { ...r, id: Date.now() + Math.random() };
  emit();
  timer = setTimeout(hideReaction, r.durationMs);
}

/** Pokazuje reakcję po obecnej (np. nowa odznaka po reakcji na ocenę). */
export function queueReaction(r: KostekReaction): void {
  if (current) queue.push(r);
  else showReaction(r);
}

export function hideReaction(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  current = null;
  emit();
  const next = queue.shift();
  if (next) setTimeout(() => showReaction(next), 350);
}

export function useKostekReaction(): ShownReaction | null {
  const [r, setR] = useState(current);
  useEffect(() => {
    listeners.add(setR);
    return () => {
      listeners.delete(setR);
    };
  }, []);
  return r;
}
