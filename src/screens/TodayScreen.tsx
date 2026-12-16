// Ekran „Dziś”: wszystko na jeden rzut oka rano – co dziś, co jutro,
// najbliższy sprawdzian z odliczaniem, sprawy do załatwienia i odznaki.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { CountdownBadge, EventRow } from '@/components/calendar/EventRow';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { listEvents } from '@/db/calendar';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { BADGES } from '@/lib/badges';
import { summarizeSubject } from '@/lib/calc';
import { addDays, formatDateWithWeekday, todayISO } from '@/lib/dates';
import { EVENT_TYPES, compareEvents, countdown, nextTest, type CalendarEvent } from '@/lib/events';
import { todayLine, todoItems } from '@/lib/today';
import { useColors } from '@/theme/colors';

export function TodayScreen() {
  const c = useColors();
  const settings = useAppSettings();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const { data: events } = useLiveQuery(listEvents);

  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const all = events ?? [];
  const todays = all.filter((e) => e.date === today).sort(compareEvents);
  const tomorrows = all.filter((e) => e.date === tomorrow).sort(compareEvents);
  const test = nextTest(all, today);
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;

  const todo = useMemo(
    () =>
      todoItems(
        (subjects ?? []).map((s) => ({
          id: s.id,
          name: s.name,
          assessments: s.assessments,
          summary: summarizeSubject(s, s.absences, s.assessments),
        })),
      ),
    [subjects],
  );

  const line = todayLine({ hour: new Date().getHours(), name: settings?.userName, today: todays, tomorrow: tomorrows, todo });
  const badgeCount = BADGES.filter((b) => settings?.badges?.[b.id]).length;
  const open = (e: CalendarEvent) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } });

  return (
    <Screen
      header={
        <View className="flex-row items-center justify-between px-5 pt-2">
          <View>
            <AppText variant="title" tone="accent" accessibilityRole="header">
              Dziś
            </AppText>
            <AppText variant="caption" tone="muted">
              {formatDateWithWeekday(today)}
            </AppText>
          </View>
          <View className="flex-row">
            <IconButton icon="ribbon-outline" label="Odznaki" tone="muted" onPress={() => router.push('/badges')} />
            <IconButton icon="settings-outline" label="Ustawienia" tone="muted" onPress={() => router.push('/settings')} />
          </View>
        </View>
      }
    >
      <KostekSays mood={line.mood} text={line.text} size={96} />

      {test && (
        <Pressable
          onPress={() => open(test)}
          accessibilityRole="button"
          accessibilityLabel={`Najbliższy sprawdzian: ${test.title}, ${countdown(test.date).label}`}
          className="flex-row items-center gap-4 rounded-card border border-line bg-surface p-4 active:opacity-80 dark:border-line-dark dark:bg-surface-dark"
        >
          <CountdownBadge date={test.date} color={EVENT_TYPES[test.type].color} size="large" />
          <View className="flex-1 gap-1">
            <AppText variant="caption" tone="muted" weight="bold">
              NAJBLIŻSZY SPRAWDZIAN
            </AppText>
            <AppText variant="heading" numberOfLines={2}>
              {test.title}
            </AppText>
            <AppText variant="caption" tone="muted">
              {[formatDateWithWeekday(test.date), test.time, subjectName(test.subjectId)].filter(Boolean).join(' · ')}
            </AppText>
          </View>
        </Pressable>
      )}

      <Section title="Dziś">
        {todays.length === 0 ? (
          <Card className="flex-row items-center gap-3">
            <AppText tone="muted" className="flex-1">
              Nic w kalendarzu.
            </AppText>
            <Button
              label="Dodaj"
              icon="add"
              variant="secondary"
              size="compact"
              onPress={() => router.push({ pathname: '/event/new', params: { date: today } })}
            />
          </Card>
        ) : (
          todays.map((e) => <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} />)
        )}
      </Section>

      <Section title="Jutro">
        {tomorrows.length === 0 ? (
          <AppText tone="muted">Jutro na razie nic.</AppText>
        ) : (
          tomorrows.map((e) => <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} />)
        )}
      </Section>

      <Section title="Do zrobienia">
        {todo.length === 0 ? (
          <Card className="flex-row items-center gap-3">
            <Ionicons name="checkmark-circle" size={26} color={c.level.ok.fg} />
            <AppText className="flex-1">Nic pilnego. Wszystko pod kontrolą!</AppText>
          </Card>
        ) : (
          <Card className="gap-0 px-2 py-1">
            {todo.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(t.subjectId) } })}
                accessibilityRole="button"
                className="min-h-[48px] flex-row items-center gap-3 rounded-xl px-2 active:bg-line dark:active:bg-line-dark"
              >
                <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.level[t.level].fg }} />
                <AppText variant="label" className="flex-1">
                  {t.text}
                </AppText>
                <Ionicons name="chevron-forward" size={18} color={c.muted} />
              </Pressable>
            ))}
          </Card>
        )}
      </Section>

      <Pressable
        onPress={() => router.push('/badges')}
        accessibilityRole="button"
        accessibilityLabel={`Odznaki: ${badgeCount} z ${BADGES.length}`}
        className="flex-row items-center gap-3 rounded-card border border-line bg-surface p-4 active:opacity-80 dark:border-line-dark dark:bg-surface-dark"
      >
        <AppText style={{ fontSize: 30, lineHeight: 36 }}>🏅</AppText>
        <View className="flex-1">
          <AppText variant="label" weight="bold">
            Odznaki: {badgeCount} z {BADGES.length}
          </AppText>
          <AppText variant="caption" tone="muted">
            Zdobywaj je i ubieraj Kostka.
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.muted} />
      </Pressable>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}
