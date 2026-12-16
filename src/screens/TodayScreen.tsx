// Ekran „Dziś”: wszystko na jeden rzut oka rano – co dziś, co jutro,
// najbliższy sprawdzian z odliczaniem i sprawy do załatwienia.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { CountdownBadge, EventRow } from '@/components/calendar/EventRow';
import { Kostek } from '@/components/kostek/Kostek';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { listEvents } from '@/db/calendar';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useVoice } from '@/hooks/useVoice';
import { summarizeSubject } from '@/lib/calc';
import { addDays, formatDateWithWeekday, todayISO } from '@/lib/dates';
import { EVENT_TYPES, compareEvents, countdown, nextTest, type CalendarEvent } from '@/lib/events';
import { LEVEL_LABEL } from '@/lib/messages';
import { todayLine, todoItems } from '@/lib/today';
import { useColors } from '@/theme/colors';

export function TodayScreen() {
  const c = useColors();
  const settings = useAppSettings();
  const voice = useVoice();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const { data: events } = useLiveQuery(listEvents);

  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const all = events ?? [];
  const todays = all.filter((e) => e.date === today).sort(compareEvents);
  const tomorrows = all.filter((e) => e.date === tomorrow).sort(compareEvents);
  const test = nextTest(all, today);
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;

  const summaries = useMemo(
    () =>
      (subjects ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        assessments: s.assessments,
        summary: summarizeSubject(s, s.absences, s.assessments),
      })),
    [subjects],
  );
  const todo = useMemo(() => todoItems(summaries), [summaries]);

  // najbliższy sprawdzian w ogóle (do „Spokój w kalendarzu. Najbliższy termin: …”)
  const anyNext = nextTest(all, today, 120);
  const line = todayLine({
    hour: new Date().getHours(),
    voice,
    today: todays,
    tomorrow: tomorrows,
    todo,
    next: anyNext ? { event: anyNext, subjectName: subjectName(anyNext.subjectId), days: countdown(anyNext.date, today).days } : null,
    subjectName,
    subjects: { count: summaries.length, allPassed: summaries.length > 0 && summaries.every((x) => x.summary.scoreStatus === 'passed' && x.summary.level === 'ok') },
  });
  const open = (e: CalendarEvent) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } });

  return (
    <Screen
      tabs
      header={
        <View className="flex-row items-center justify-between px-[18px] pt-3">
          <View>
            <AppText variant="caption" tone="muted">
              {formatDateWithWeekday(today)}
            </AppText>
            <AppText variant="title" accessibilityRole="header">
              Dziś
            </AppText>
          </View>
          <View className="flex-row items-center">
            {/* tryb „sama ikona”: Kostek bez dymków, tylko z miną */}
            {settings?.kostekMode === 'icon' && <Kostek mood={line.mood} size={40} framing="bust" />}
            <IconButton icon="settings-outline" label="Ustawienia" tone="muted" onPress={() => router.push('/settings')} />
          </View>
        </View>
      }
    >
      <KostekSays mood={line.mood} text={line.text} size={80} />

      {test && (
        <Pressable
          onPress={() => open(test)}
          accessibilityRole="button"
          accessibilityLabel={`Najbliższy sprawdzian: ${test.title}, ${countdown(test.date).label}`}
          className="flex-row items-center gap-4 rounded-card bg-surface p-[18px] active:opacity-80 dark:bg-surface-dark"
        >
          <CountdownBadge date={test.date} color={EVENT_TYPES[test.type].color} size="large" />
          <View className="flex-1 gap-1">
            <AppText variant="caption" tone="accent" weight="bold">
              Najbliższy sprawdzian
            </AppText>
            <AppText variant="section" numberOfLines={2}>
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
            <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: c.level.ok.bg }}>
              <Ionicons name="checkmark" size={22} color={c.level.ok.fg} />
            </View>
            <AppText className="flex-1">Nic pilnego. Wszystko pod kontrolą!</AppText>
          </Card>
        ) : (
          // karty ostrzeżeń: tło w kolorze statusu + słowny opis statusu
          <View className="gap-2.5">
            {todo.map((t) => {
              const lv = c.level[t.level];
              return (
                <Pressable
                  key={t.key}
                  onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(t.subjectId) } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${LEVEL_LABEL[t.level]}: ${t.text}`}
                  className="min-h-[56px] flex-row items-center gap-3 rounded-item px-4 py-3 active:opacity-80"
                  style={{ backgroundColor: lv.bg }}
                >
                  <View className="h-3 w-3 rounded-full" style={{ backgroundColor: lv.bar }} />
                  <View className="flex-1 gap-0.5">
                    <AppText variant="caption" weight="bold" style={{ color: lv.fg }}>
                      {LEVEL_LABEL[t.level]}
                    </AppText>
                    <AppText variant="label" style={{ color: c.dark ? c.ink : '#0F1720' }}>
                      {t.text}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={lv.fg} />
                </Pressable>
              );
            })}
          </View>
        )}
      </Section>

    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <AppText variant="section">{title}</AppText>
      {children}
    </View>
  );
}
