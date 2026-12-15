// Lokalne powiadomienia (expo-notifications): przypomnienie dzień przed wpisem o 18:00.

import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { setEventNotificationId } from '@/db/calendar';
import { EVENT_TYPES, reminderMoment, type CalendarEvent } from '@/lib/events';

// W przeglądarce zaplanowane powiadomienia nie są obsługiwane – tam wszystko jest no-op.
const SUPPORTED = Platform.OS !== 'web';

if (SUPPORTED) Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Prosi o zgodę na powiadomienia (tylko raz pokazuje systemowe okno). */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!SUPPORTED) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

/**
 * Ustawia (albo usuwa) przypomnienie dla wpisu zgodnie z jego polem `remind`
 * i zapisuje identyfikator powiadomienia w bazie.
 */
export async function syncReminder(
  db: SQLiteDatabase,
  event: CalendarEvent,
  subjectName: string | null,
): Promise<void> {
  if (!SUPPORTED) return;
  try {
    if (event.notificationId) {
      await Notifications.cancelScheduledNotificationAsync(event.notificationId);
    }
    let newId: string | null = null;
    const when = event.remind ? reminderMoment(event.date) : null;
    if (when && (await ensureNotificationPermission())) {
      const type = EVENT_TYPES[event.type];
      newId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `Jutro: ${type.label.toLowerCase()}${subjectName ? ` – ${subjectName}` : ''}`,
          body: `${event.title}${event.time ? ` o ${event.time}` : ''}. Kostek trzyma kciuki!`,
          data: { eventId: event.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    }
    await setEventNotificationId(db, event.id, newId);
  } catch (e) {
    console.warn('Nie udało się ustawić przypomnienia', e);
  }
}

export async function cancelReminder(notificationId: string | null): Promise<void> {
  if (!notificationId || !SUPPORTED) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // powiadomienie mogło już wygasnąć
  }
}

export async function cancelAllReminders(): Promise<void> {
  if (!SUPPORTED) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // brak uprawnień – nic do anulowania
  }
}
