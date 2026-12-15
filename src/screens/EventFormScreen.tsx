// Dodawanie i edycja wpisu w kalendarzu.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { MonthCalendar, type MonthValue } from '@/components/calendar/MonthCalendar';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { notify } from '@/components/ui/confirm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextField } from '@/components/ui/TextField';
import { TimeField } from '@/components/ui/TimeField';
import { createEvent, getEvent, updateEvent, type EventInput } from '@/db/calendar';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { formatNumber } from '@/lib/calc';
import { formatDateWithWeekday, parseISODate, todayISO } from '@/lib/dates';
import {
  EVENT_TYPES,
  EVENT_TYPE_ORDER,
  countdown,
  defaultTitle,
  isTest,
  typeForCategory,
  type EventType,
} from '@/lib/events';
import { ensureNotificationPermission, syncReminder } from '@/services/reminders';

export type EventFormParams = {
  id?: number;
  date?: string;
  type?: EventType;
  subjectId?: number;
  assessmentId?: number;
};

export function EventFormScreen({ id, date: initialDate, type: initialType, subjectId: initialSubject, assessmentId: initialAssessment }: EventFormParams) {
  const db = useSQLiteContext();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const editing = id !== undefined;

  const [loaded, setLoaded] = useState(!editing);
  const [type, setType] = useState<EventType>(initialType ?? 'colloquium');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? todayISO());
  const [hasTime, setHasTime] = useState(false);
  const [time, setTime] = useState('10:00');
  const [subjectId, setSubjectId] = useState<number | null>(initialSubject ?? null);
  const [assessmentId, setAssessmentId] = useState<number | null>(initialAssessment ?? null);
  const [note, setNote] = useState('');
  const [remind, setRemind] = useState(false);
  const [countdownOn, setCountdownOn] = useState(isTest(initialType ?? 'colloquium'));
  const [countdownTouched, setCountdownTouched] = useState(false);
  const [showCalendar, setShowCalendar] = useState(!initialDate && !editing);
  const [month, setMonth] = useState<MonthValue>(() => {
    const d = parseISODate(initialDate ?? todayISO());
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [saving, setSaving] = useState(false);

  // Edycja: wczytaj wpis.
  useEffect(() => {
    if (!editing) return;
    getEvent(db, id).then((e) => {
      if (!e) return;
      setType(e.type);
      setTitle(e.title);
      setDate(e.date);
      setHasTime(!!e.time);
      if (e.time) setTime(e.time);
      setSubjectId(e.subjectId);
      setAssessmentId(e.assessmentId);
      setNote(e.note);
      setRemind(e.remind);
      setCountdownOn(e.countdown);
      setCountdownTouched(true);
      const d = parseISODate(e.date);
      setMonth({ year: d.getFullYear(), month: d.getMonth() });
      setLoaded(true);
    });
  }, [db, editing, id]);

  // Nowy wpis z pozycji punktowej: ustaw typ wg grupy.
  const subject = subjects?.find((s) => s.id === subjectId) ?? null;
  const linkedAssessment = subject?.assessments.find((a) => a.id === assessmentId) ?? null;
  useEffect(() => {
    if (!editing && initialAssessment && linkedAssessment && !initialType) {
      const t = typeForCategory(linkedAssessment.category);
      if (t !== 'other') setType(t);
    }
    // tylko przy pierwszym wczytaniu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedAssessment?.id]);

  function changeType(t: EventType) {
    setType(t);
    if (!countdownTouched) setCountdownOn(isTest(t));
    if (!isTest(t)) setAssessmentId(null);
  }

  function changeSubject(sid: number | null) {
    setSubjectId(sid);
    setAssessmentId(null);
  }

  async function toggleRemind(v: boolean) {
    if (!v) return setRemind(false);
    const ok = await ensureNotificationPermission();
    if (ok) setRemind(true);
    else
      notify(
        'Powiadomienia są wyłączone',
        'Żeby Kostek mógł przypominać, zezwól na powiadomienia w ustawieniach telefonu lub przeglądarki.',
      );
  }

  // Pozycje punktowe pasujące do typu (gdy brak pasujących – wszystkie).
  const assessmentOptions = useMemo(() => {
    if (!subject || !isTest(type)) return [];
    const matching = subject.assessments.filter((a) => typeForCategory(a.category) === type);
    return matching.length ? matching : subject.assessments;
  }, [subject, type]);

  const suggestedTitle = linkedAssessment
    ? `${linkedAssessment.name} – ${subject?.name}`
    : defaultTitle(type, subject?.name ?? null);

  async function save() {
    setSaving(true);
    try {
      const input: EventInput = {
        title: title.trim() || suggestedTitle,
        type,
        date,
        time: hasTime ? time : null,
        subjectId,
        assessmentId: isTest(type) ? assessmentId : null,
        note: note.trim(),
        remind,
        countdown: countdownOn,
      };
      const eventId = editing ? id : await createEvent(db, input);
      if (editing) await updateEvent(db, id, input);
      const saved = await getEvent(db, eventId);
      if (saved) await syncReminder(db, saved, subject?.name ?? null);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  const cd = countdown(date);
  const kostekText = editing
    ? 'Zmieniamy wpis. Wszystko poprawisz tutaj.'
    : isTest(type) && subject && assessmentOptions.length
      ? 'Które to zaliczenie? Połączę wpis z punktami, żeby łatwo wpisać wynik.'
      : 'Co dopisujemy do kalendarza? Policzę, ile dni zostało.';

  if (!loaded) return <Screen header={<ScreenHeader backIcon="close" />}>{null}</Screen>;

  return (
    <Screen
      header={<ScreenHeader title={editing ? 'Edytuj wpis' : 'Nowy wpis'} backIcon="close" />}
      footer={<Button label="Zapisz" icon="checkmark" onPress={save} loading={saving} />}
    >
      <KostekSays mood="happy" text={kostekText} size={76} />

      <View className="gap-2">
        <AppText variant="caption" tone="muted">
          Rodzaj
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {EVENT_TYPE_ORDER.map((t) => (
            <TypeChip key={t} type={t} selected={t === type} onPress={() => changeType(t)} />
          ))}
        </View>
      </View>

      <View className="gap-2">
        <AppText variant="caption" tone="muted">
          Przedmiot (opcjonalnie)
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Bez przedmiotu" selected={subjectId === null} onPress={() => changeSubject(null)} />
          {(subjects ?? []).map((s) => (
            <Chip key={s.id} label={s.name} selected={s.id === subjectId} onPress={() => changeSubject(s.id)} />
          ))}
        </View>
      </View>

      {assessmentOptions.length > 0 && (
        <View className="gap-2">
          <AppText variant="caption" tone="muted">
            Połącz z punktami
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            <Chip label="Nie łącz" selected={assessmentId === null} onPress={() => setAssessmentId(null)} />
            {assessmentOptions.map((a) => (
              <Chip
                key={a.id}
                label={a.score === null ? a.name : `${a.name} ✓ ${formatNumber(a.score)}`}
                selected={a.id === assessmentId}
                onPress={() => setAssessmentId(a.id)}
              />
            ))}
          </View>
        </View>
      )}

      <TextField label="Tytuł" placeholder={suggestedTitle} value={title} onChangeText={setTitle} maxLength={60} />

      <Card className="gap-3">
        <Pressable
          onPress={() => setShowCalendar((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`Data: ${formatDateWithWeekday(date)}, ${cd.label}. ${showCalendar ? 'Zwiń kalendarz' : 'Zmień datę'}`}
          className="min-h-[44px] flex-row items-center justify-between"
        >
          <View>
            <AppText variant="caption" tone="muted">
              Data
            </AppText>
            <AppText variant="heading">
              {formatDateWithWeekday(date)}
              <AppText variant="label" tone="accent">{`  ·  ${cd.label}`}</AppText>
            </AppText>
          </View>
          <AppText variant="caption" tone="accent" weight="bold">
            {showCalendar ? 'Zwiń' : 'Zmień'}
          </AppText>
        </Pressable>
        {showCalendar && (
          <MonthCalendar
            value={month}
            onChangeMonth={setMonth}
            selected={date}
            onSelect={(iso) => {
              setDate(iso);
              setShowCalendar(false);
            }}
          />
        )}
        <SwitchRow label="Konkretna godzina" value={hasTime} onChange={setHasTime} />
        {hasTime && <TimeField value={time} onChange={setTime} />}
      </Card>

      <TextField
        label="Notatka"
        placeholder="np. sala 12, zakres: kończyna górna"
        value={note}
        onChangeText={setNote}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 96, paddingTop: 14 }}
        maxLength={2000}
      />

      <Card className="gap-1">
        <SwitchRow
          label="Odliczanie na ekranie głównym"
          hint="Kostek pokaże, ile dni zostało"
          value={countdownOn}
          onChange={(v) => {
            setCountdownOn(v);
            setCountdownTouched(true);
          }}
        />
        {/* W przeglądarce nie da się zaplanować powiadomienia na zamkniętą stronę. */}
        {Platform.OS !== 'web' && (
          <SwitchRow label="Przypomnij dzień wcześniej" hint="Powiadomienie o 18:00" value={remind} onChange={toggleRemind} />
        )}
      </Card>
    </Screen>
  );
}

function TypeChip({ type, selected, onPress }: { type: EventType; selected: boolean; onPress: () => void }) {
  const t = EVENT_TYPES[type];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={t.label}
      className="min-h-[44px] flex-row items-center gap-2 rounded-full border px-4"
      style={{ borderColor: selected ? t.color : t.color + '55', backgroundColor: selected ? t.color : t.color + '14' }}
    >
      {!selected && <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} />}
      <AppText variant="label" weight="bold" style={selected ? { color: '#fff' } : undefined}>
        {t.label}
      </AppText>
    </Pressable>
  );
}
