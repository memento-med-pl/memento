// Ekran „Dziś”: wszystko na jeden rzut oka rano – co dziś, co jutro,
// najbliższy sprawdzian z odliczaniem i sprawy do załatwienia.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { DateTile, EventRow, NeedLine } from '@/components/calendar/EventRow';
import { Kostek } from '@/components/kostek/Kostek';
import { ScorePrompt } from '@/components/ScorePrompt';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProfileButton } from '@/components/ui/ProfileButton';
import { Screen } from '@/components/ui/Screen';
import { listEvents } from '@/db/calendar';
import { updateSettings } from '@/db/settings';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useToday } from '@/hooks/useToday';
import { useVoice } from '@/hooks/useVoice';
import { effectiveScore, formatNumber, retakePending, summarizeSubject, type SubjectSummary } from '@/lib/calc';
import { addDays, formatDateWithWeekday } from '@/lib/dates';
import { EVENT_TYPES, compareEvents, countdown, isTest, nextTest, type CalendarEvent } from '@/lib/events';
import { LEVEL_LABEL } from '@/lib/messages';
import { neededFor } from '@/lib/need';
import { todayLine, todoItems, type TodoItem } from '@/lib/today';
import type { Assessment } from '@/lib/types';
import { useColors } from '@/theme/colors';

export function TodayScreen() {
  const c = useColors();
  const settings = useAppSettings();
  const voice = useVoice();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const { data: events } = useLiveQuery(listEvents);

  const today = useToday();
  const tomorrow = addDays(today, 1);
  const all = events ?? [];
  const todays = all.filter((e) => e.date === today).sort(compareEvents);
  const tomorrows = all.filter((e) => e.date === tomorrow).sort(compareEvents);
  // „Wkrótce”: pojutrze i dzień później – przypomnienie w aplikacji (na iPhonie w przeglądarce nie ma powiadomień).
  const soonEnd = addDays(today, 3);
  const soon = all.filter((e) => e.date > tomorrow && e.date <= soonEnd).sort(compareEvents);
  // Najbliższy sprawdzian w tygodniu – ale nie ten, który już widać w „Dziś”/„Jutro”/„Wkrótce” (bez powtórki).
  const test = nextTest(all.filter((e) => e.date > soonEnd), today);
  // gdy bliższy sprawdzian jest już wyżej/niżej na liście, ta karta pokazuje „następny”, nie „najbliższy”
  const testLabel = all.some((e) => isTest(e.type) && e.date >= today && e.date <= soonEnd) ? 'Następny sprawdzian' : 'Najbliższy sprawdzian';
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;
  // termin połączony z pozycją w przedmiocie → przedmiot i pozycja
  const linked = (e: CalendarEvent) => {
    if (e.assessmentId === null) return null;
    const subject = subjects?.find((s) => s.id === e.subjectId);
    const assessment = subject?.assessments.find((a) => a.id === e.assessmentId);
    return subject && assessment ? { subject, assessment } : null;
  };
  // „Ile potrzebuję z tego sprawdzianu?”
  const needOf = (e: CalendarEvent) => {
    const l = linked(e);
    return l ? neededFor(l.subject, l.subject.assessments, l.assessment) : null;
  };
  // „Wpisz wyniki”: sprawdzian był (do 2 tygodni temu), a wyniku jeszcze nie ma – po jednej karcie na pozycję
  // (poprawka w toku się nie liczy – stary termin to nie termin poprawy)
  const toScore: { event: CalendarEvent; subject: NonNullable<typeof subjects>[number]; assessment: Assessment }[] = [];
  for (const e of [...all].sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0))) {
    if (e.date >= today || e.date < addDays(today, -14)) continue;
    const l = linked(e);
    if (!l || l.assessment.score !== null || l.assessment.previousScores.length > 0) continue;
    if (toScore.some((x) => x.assessment.id === l.assessment.id)) continue;
    toScore.push({ event: e, ...l });
  }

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
  // „Wszystko zaliczone”: za pierwszym razem Kostek świętuje, potem jest po prostu spokojny.
  const allPassed = summaries.length > 0 && summaries.every((x) => x.summary.scoreStatus === 'passed' && x.summary.level === 'ok');
  const celebrating = useRef(false);
  if (settings && allPassed && !settings.allPassedCelebrated) celebrating.current = true;
  if (!allPassed) celebrating.current = false;
  useEffect(() => {
    if (!settings || !subjects) return;
    if (allPassed !== settings.allPassedCelebrated) updateSettings({ allPassedCelebrated: allPassed });
  }, [allPassed, settings, subjects]);

  const line = todayLine({
    hour: new Date().getHours(),
    voice,
    today: todays,
    tomorrow: tomorrows,
    todo,
    next: anyNext ? { event: anyNext, subjectName: subjectName(anyNext.subjectId), days: countdown(anyNext.date, today).days } : null,
    subjectName,
    subjects: { count: summaries.length, allPassed },
    celebrate: celebrating.current,
    retakeOf: (e) => {
      const l = linked(e);
      return l && retakePending(l.assessment) ? l.assessment.name : null;
    },
  });
  const testNeed = test ? needOf(test) : null;
  const open = (e: CalendarEvent) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } });

  return (
    <Screen
      tabs
      header={
        <View className="flex-row items-center justify-between px-[18px] pt-3">
          <AppText variant="title" weight="number" accessibilityRole="header">
            memento
          </AppText>
          <View className="flex-row items-center gap-2">
            {/* tryb „sama ikona”: Kostek bez dymków, tylko z miną */}
            {settings?.kostekMode === 'icon' && <Kostek mood={line.mood} size={40} framing="bust" />}
            <ProfileButton />
          </View>
        </View>
      }
    >
      <KostekSays mood={line.mood} text={line.text} strong={line.strong} size={80} />

      {test && (
        <Pressable
          onPress={() => open(test)}
          accessibilityRole="button"
          accessibilityLabel={`${testLabel}: ${test.title}, ${countdown(test.date).label}${testNeed ? `. ${testNeed.text}` : ''}`}
          className="flex-row items-center gap-4 rounded-card bg-surface p-[18px] active:opacity-80 dark:bg-surface-dark"
        >
          <DateTile date={test.date} size="large" />
          <View className="flex-1 gap-0.5">
            <AppText variant="caption" tone="muted">
              {testLabel} · {countdown(test.date).label}
            </AppText>
            <AppText variant="section" numberOfLines={2}>
              {test.title}
            </AppText>
            <AppText variant="caption" tone="muted">
              {[formatDateWithWeekday(test.date), test.time, subjectName(test.subjectId)].filter(Boolean).join(' · ')}
            </AppText>
            {testNeed && <NeedLine need={testNeed} />}
          </View>
        </Pressable>
      )}

      {toScore.length > 0 && (
        <Section title="Wpisz wyniki">
          {toScore.map((x) => (
            <ScorePrompt key={x.assessment.id} event={x.event} subject={x.subject} assessment={x.assessment} />
          ))}
        </Section>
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
          todays.map((e) => <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} need={needOf(e)} />)
        )}
      </Section>

      <Section title="Jutro">
        {tomorrows.length === 0 ? (
          <AppText tone="muted">Jutro na razie nic.</AppText>
        ) : (
          tomorrows.map((e) => <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} need={needOf(e)} />)
        )}
      </Section>

      {soon.length > 0 && (
        <Section title="Wkrótce">
          {soon.map((e) => (
            <EventRow key={e.id} event={e} subjectName={subjectName(e.subjectId)} onPress={() => open(e)} need={needOf(e)} showDate />
          ))}
        </Section>
      )}

      <Section title="Do zrobienia">
        {todo.length === 0 ? (
          <Card className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: c.level.ok.bg }}>
              <Ionicons name="checkmark" size={22} color={c.level.ok.fg} />
            </View>
            <AppText className="flex-1">Nic pilnego. Wszystko pod kontrolą!</AppText>
          </Card>
        ) : (
          // karty ostrzeżeń: tło w kolorze statusu, duża liczba, przedmiot, krótki opis + słowny status
          <View className="flex-row flex-wrap gap-3">
            {todo.map((t, i) => {
              const lv = c.level[t.level];
              const card = warningCard(t, summaries.find((x) => x.id === t.subjectId));
              const wide = todo.length % 2 === 1 && i === todo.length - 1;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(t.subjectId) } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${LEVEL_LABEL[t.level]}: ${t.text}`}
                  className="gap-1 rounded-[24px] p-4 active:opacity-80"
                  style={{ backgroundColor: lv.bg, flexBasis: wide ? '100%' : '47%', flexGrow: 1 }}
                >
                  <AppText variant="caption" weight="bold" style={{ color: lv.fg }}>
                    {card.label}
                  </AppText>
                  {card.value !== null && (
                    <View className="flex-row items-baseline">
                      <AppText variant="number" style={{ color: c.ink }}>
                        {card.value}
                      </AppText>
                      {card.of !== null && (
                        <AppText variant="section" weight="number" style={{ color: lv.fg }}>
                          {' '}/ {card.of}
                        </AppText>
                      )}
                    </View>
                  )}
                  <AppText variant="label" weight="bold" style={{ color: c.ink }}>
                    {card.subject}
                  </AppText>
                  <AppText variant="caption" style={{ color: lv.fg }}>
                    {card.detail}
                  </AppText>
                  {/* słowo statusu – nie tylko kolor */}
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <View className="h-2 w-2 rounded-full" style={{ backgroundColor: lv.bar }} />
                    <AppText variant="caption" weight="bold" style={{ color: lv.fg }}>
                      {LEVEL_LABEL[t.level]}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </Section>

    </Screen>
  );
}

type Summ = { id: number; name: string; assessments: Assessment[]; summary: SubjectSummary };

/**
 * Jak pokazać sprawę z listy „Do zrobienia” na karcie ostrzeżenia: etykieta, duża liczba
 * i krótki opis. Tylko prezentacja – liczby pochodzą z istniejącego podsumowania przedmiotu,
 * a opis to dotychczasowy tekst sprawy (bez nazwy przedmiotu, która jest osobno).
 */
function warningCard(t: TodoItem, s: Summ | undefined) {
  const subject = s?.name ?? '';
  const prefix = `${subject}: `;
  const detail = t.text.startsWith(prefix) ? t.text.slice(prefix.length) : t.text;
  const kind = t.key.slice(String(t.subjectId).length + 1);
  const base = { subject, detail: detail.charAt(0).toUpperCase() + detail.slice(1) };
  if (!s) return { ...base, label: 'Sprawa', value: null, of: null };
  const sum = s.summary;
  if (kind.startsWith('abs')) {
    return { ...base, label: 'Nieobecności', value: String(sum.absences.count), of: String(sum.absences.limit) };
  }
  if (kind === 'score') {
    return sum.mode === 'grades'
      ? { ...base, label: 'Średnia', value: sum.grades.average !== null ? formatNumber(sum.grades.average) : '–', of: formatNumber(sum.grades.target) }
      : { ...base, label: 'Punkty', value: formatNumber(sum.points.earned), of: formatNumber(sum.points.total) };
  }
  if (kind.startsWith('retake')) {
    const a = s.assessments.find((x) => `retake-${x.id}` === kind && retakePending(x));
    return { ...base, label: 'Poprawka', value: a ? formatNumber(effectiveScore(a) ?? 0) : null, of: a ? formatNumber(a.maxPoints) : null };
  }
  return { ...base, label: 'Do poprawy', value: null, of: null };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <AppText variant="section">{title}</AppText>
      {children}
    </View>
  );
}
