import { compareEvents, type CalendarEvent } from '@/lib/events';

import { getData, mutate, nextId } from './store';

export type EventInput = Omit<CalendarEvent, 'id' | 'notificationId'>;

export async function listEvents(): Promise<CalendarEvent[]> {
  return [...getData().events].sort(compareEvents);
}

export async function getEvent(id: number): Promise<CalendarEvent | null> {
  return getData().events.find((e) => e.id === id) ?? null;
}

export async function createEvent(e: EventInput): Promise<number> {
  return mutate((d) => {
    const id = nextId(d);
    d.events.push({ ...e, title: e.title.trim(), id, notificationId: null });
    return id;
  });
}

export async function updateEvent(id: number, e: EventInput): Promise<void> {
  await mutate((d) => {
    const i = d.events.findIndex((x) => x.id === id);
    if (i >= 0) d.events[i] = { ...d.events[i], ...e, title: e.title.trim() };
  });
}

export async function setEventNotificationId(id: number, notificationId: string | null): Promise<void> {
  await mutate((d) => {
    const ev = d.events.find((x) => x.id === id);
    if (ev) ev.notificationId = notificationId;
  });
}

export async function deleteEvent(id: number): Promise<void> {
  await mutate((d) => {
    d.events = d.events.filter((e) => e.id !== id);
  });
}
