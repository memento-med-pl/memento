import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { useToday } from '@/hooks/useToday';
import { useVoice } from '@/hooks/useVoice';
import { addDays, formatDateWithWeekday, parseISODate } from '@/lib/dates';
import { EVENT_TYPES, compareEvents, groupUpcoming, type CalendarEvent } from '@/lib/events';
import { KOSTEK_TEXT } from '@/lib/messages';
import { quietWeekText } from '@/lib/today';
import { enterUp } from '@/theme/motion';

type Mode = 'upcoming' | 'month';

export function CalendarScreen() {
  const { data: events } = useLiveQuery(listEvents);
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const [mode, setMode] = useState<Mode>('upcoming');
  const today = useToday();
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState<MonthValue>(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Po północy (albo rano po nocy w tle) zaznaczenie „dziś” przechodzi na nowy dzień,
  // chyba że ktoś sam wybrał inny dzień albo miesiąc.
  const prevToday = useRef(today);
  useEffect(() => {
    const prev = prevToday.current;
    if (prev === today) return;
    prevToday.current = today;
    setSelected((s) => (s === prev ? today : s));
    setMonth((m) => {
      const p = parseISODate(prev);
      if (m.year !== p.getFullYear() || m.month !== p.getMonth()) return m;
      const t = parseISODate(today);
      return { year: t.getFullYear(), month: t.getMonth() };
    });
  }, [today]);

  const all = events ?? [];
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;

  const sections = useMemo(() => groupUpcoming(all, today), [all, today]);
  const dots = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const e of all) (map[e.date] ??= []).push(EVENT_TYPES[e.type].color);
    return map;
  }, [all]);
  const dayEvents = all.filter((e) => e.date === selected).sort(compareEvents);

  // Kostek odzywa się tylko przy pustym kalendarzu albo gdy w najbliższym tygodniu nic nie ma.
  const voice = useVoice();
  const weekEnd = addDays(today, 7);
  const quietWeek = !all.some((e) => e.date >= today && e.date <= weekEnd);
  const kostek = !events
    ? null
    : all.length === 0
      ? { mood: 'hello' as const, text: KOSTEK_TEXT.emptyCalendar, essential: true }
      : quietWeek
        ? { mood: 'sleep' as const, text: quietWeekText(voice), essential: false }
        : null;

  const open = (e: CalendarEvent) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } });

  return (
    <Screen
      tabs
      header={
        <View className="px-[18px] pb-1 pt-3">
          <AppText variant="title" accessibilityRole="header">
            Kalendarz
          </AppText>
        </View>
      }
    >
      {kostek && <KostekSays mood={kostek.mood} text={kostek.text} size={72} essential={kostek.essential} />}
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
          {sections.length === 0 && all.length > 0 && (
            <AppText tone="muted" className="text-center">
              Nic zaplanowanego na najbliższe dni.
            </AppText>
          )}
          {sections.map((s, si) => (
            <Animated.View key={s.key} entering={enterUp(si)} className="gap-2">
              <AppText variant="section">{s.title}</AppText>
              {s.data.map((e) => (
                <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} showDate={s.key !== 'today' && s.key !== 'tomorrow'} />
              ))}
            </Animated.View>
          ))}
        </>
      ) : (
        <>
          <Card className="px-3">
            <MonthCalendar value={month} onChangeMonth={setMonth} selected={selected} onSelect={setSelected} dots={dots} />
          </Card>
          <AppText variant="section">{formatDateWithWeekday(selected)}</AppText>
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
