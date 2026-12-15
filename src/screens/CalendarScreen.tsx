import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { EventRow } from '@/components/calendar/EventRow';
import { MonthCalendar, type MonthValue } from '@/components/calendar/MonthCalendar';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { listEvents } from '@/db/calendar';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { formatDateWithWeekday, todayISO } from '@/lib/dates';
import { EVENT_TYPES, compareEvents, groupUpcoming, nextTest, reminderSentence, type CalendarEvent } from '@/lib/events';
import { greet } from '@/lib/messages';
import { enterUp } from '@/theme/motion';

type Mode = 'upcoming' | 'month';

export function CalendarScreen() {
  const settings = useAppSettings();
  const { data: events } = useLiveQuery(listEvents);
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const [mode, setMode] = useState<Mode>('upcoming');
  const today = todayISO();
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState<MonthValue>(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const all = events ?? [];
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;

  const sections = useMemo(() => groupUpcoming(all, today), [all, today]);
  const dots = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const e of all) (map[e.date] ??= []).push(EVENT_TYPES[e.type].color);
    return map;
  }, [all]);
  const dayEvents = all.filter((e) => e.date === selected).sort(compareEvents);

  const test = nextTest(all, today);
  const kostek = test
    ? { mood: 'happy' as const, text: `${greet(settings?.userName)} ${reminderSentence(test, subjectName(test.subjectId), today)}` }
    : all.length === 0
      ? {
          mood: 'happy' as const,
          text: 'Wpisz tu kolokwia, wejściówki, egzaminy i zajęcia. Policzę, ile dni zostało do każdego!',
        }
      : { mood: 'happy' as const, text: 'W tym tygodniu żadnych sprawdzianów. Dobry moment na naukę „na zapas”!' };

  const open = (e: CalendarEvent) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } });

  return (
    <Screen
      header={
        <View className="px-5 pb-1 pt-2">
          <AppText variant="title" accessibilityRole="header">
            Kalendarz
          </AppText>
        </View>
      }
    >
      <KostekSays mood={kostek.mood} text={kostek.text} size={84} />
      <SegmentedControl
        value={mode}
        onChange={setMode}
        options={[
          { value: 'upcoming', label: 'Najbliższe' },
          { value: 'month', label: 'Miesiąc' },
        ]}
      />

      {mode === 'upcoming' ? (
        <>
          <Button label="Dodaj wpis" icon="add" onPress={() => router.push('/event/new')} />
          {sections.length === 0 && (
            <AppText tone="muted" className="text-center">
              Nic zaplanowanego. Dodaj pierwszy wpis!
            </AppText>
          )}
          {sections.map((s, si) => (
            <Animated.View key={s.key} entering={enterUp(si)} className="gap-2">
              <AppText variant="heading">{s.title}</AppText>
              {s.data.map((e) => (
                <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} showDate={s.key !== 'today' && s.key !== 'tomorrow'} />
              ))}
            </Animated.View>
          ))}
        </>
      ) : (
        <>
          <Card className="px-2">
            <MonthCalendar value={month} onChangeMonth={setMonth} selected={selected} onSelect={setSelected} dots={dots} />
          </Card>
          <AppText variant="heading">{formatDateWithWeekday(selected)}</AppText>
          {dayEvents.length === 0 && (
            <AppText tone="muted">Brak wpisów tego dnia.</AppText>
          )}
          {dayEvents.map((e) => (
            <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} />
          ))}
          <Button
            label="Dodaj na ten dzień"
            icon="add"
            variant="secondary"
            onPress={() => router.push({ pathname: '/event/new', params: { date: selected } })}
          />
        </>
      )}
    </Screen>
  );
}
