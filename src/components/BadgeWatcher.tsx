// Pilnuje odznak: po każdej zmianie danych sprawdza, czy zdobyto nową,
// zapisuje ją i prosi Kostka o gratulacje.

import { useEffect } from 'react';

import { getData } from '@/db/store';
import { updateSettings } from '@/db/settings';
import { useLiveQuery } from '@/db/useLiveQuery';
import { badgeMessage, earnedBadges, newBadges } from '@/lib/badges';
import { queueReaction } from '@/services/kostekReaction';

let checking = false;

export function BadgeWatcher() {
  // „wersja” danych – zmienia się po każdej zmianie w magazynie
  const { data } = useLiveQuery(() => getData());

  useEffect(() => {
    if (!data || !data.settings.onboarded || checking) return;
    const earned = earnedBadges({
      subjects: data.subjects,
      absences: data.absences,
      assessments: data.assessments,
      eventsCount: data.events.length,
      lastBackupAt: data.settings.lastBackupAt,
      startedAt: data.settings.startedAt,
    });
    const fresh = newBadges(earned, data.settings.badges);
    if (fresh.length === 0) return;
    checking = true;
    const now = new Date().toISOString();
    updateSettings({ badges: { ...data.settings.badges, ...Object.fromEntries(fresh.map((id) => [id, now])) } })
      .then(() => queueReaction({ mood: 'celebrating', text: badgeMessage(fresh, data.settings.userName), durationMs: 5500 }))
      .finally(() => {
        checking = false;
      });
  }, [data]);

  return null;
}
