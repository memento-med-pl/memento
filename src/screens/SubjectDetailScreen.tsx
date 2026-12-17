import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { KostekSays } from '@/components/kostek/KostekSays';
import { QuickScore } from '@/components/QuickScore';
import { ScoreRow } from '@/components/ScoreRow';
import { AppText } from '@/components/ui/AppText';
import { confirmAsync } from '@/components/ui/confirm';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DateStepper } from '@/components/ui/DateStepper';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Snackbar, useSnackbar } from '@/components/ui/Snackbar';
import { StatusPill } from '@/components/ui/StatusPill';
import { Stepper } from '@/components/ui/Stepper';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextField } from '@/components/ui/TextField';
import {
  addAssessment,
  deleteAbsence,
  deleteAssessment,
  deleteSubject,
  getSubjectWithData,
  setGradingMode,
  updateSubject,
  type SubjectWithData,
} from '@/db/subjects';
import { listEvents } from '@/db/calendar';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useVoice } from '@/hooks/useVoice';
import { effectiveScore, formatNumber, gradeFraction, summarizeAbsences, summarizeSubject, type SubjectSummary } from '@/lib/calc';
import { formatDateWithWeekday, todayISO } from '@/lib/dates';
import { absencesTabLine, subjectLine } from '@/lib/messages';
import { MAX_GRADE, type Assessment, type GradingMode } from '@/lib/types';
import { markAbsenceMadeUp, recordAbsence } from '@/services/scoring';
import { useColors } from '@/theme/colors';
import { enterUp } from '@/theme/motion';

type Tab = 'absences' | 'points' | 'settings';

export function SubjectDetailScreen({
  id,
  initialTab = 'points',
  openAdd = false,
}: {
  id: number;
  initialTab?: Tab;
  /** Z menu „+”: od razu otwórz formularz nieobecności / wyniku. */
  openAdd?: boolean;
}) {
  const voice = useVoice();
  const { data: subject, loading } = useLiveQuery(() => getSubjectWithData(id), [id]);
  const [tab, setTab] = useState<Tab>(initialTab);
  // formularz z menu „+” otwiera się tylko raz – po zmianie zakładki już nie
  const [autoAdd, setAutoAdd] = useState(openAdd);
  const snack = useSnackbar();

  const summary = useMemo(
    () => (subject ? summarizeSubject(subject, subject.absences, subject.assessments) : null),
    [subject],
  );

  if (!subject || !summary) {
    return (
      <Screen header={<ScreenHeader />}>
        {!loading && <AppText tone="muted">Nie znaleziono przedmiotu.</AppText>}
      </Screen>
    );
  }

  // Kostek zawsze na górze – przy ostrzeżeniu konkret, a gdy wszystko gra – spokojny.
  const line = subjectLine(subject.name, summary, voice);

  return (
    <View className="flex-1">
      <Screen header={<ScreenHeader large title={subject.name} right={<StatusPill level={summary.level} />} />}>
        <KostekSays mood={line.mood} text={line.text} strong={line.strong} size={60} />
        <Overview summary={summary} />
        <SegmentedControl
          value={tab}
          onChange={(t) => {
            setAutoAdd(false);
            setTab(t);
          }}
          options={[
            { value: 'points', label: subject.gradingMode === 'grades' ? 'Oceny' : 'Punkty' },
            { value: 'absences', label: 'Nieobecności' },
            { value: 'settings', label: 'Ustawienia' },
          ]}
        />
        <Animated.View key={tab} entering={enterUp(0)} className="gap-3">
          {tab === 'absences' && <AbsencesTab subject={subject} snack={snack} startAdding={autoAdd && initialTab === 'absences'} />}
          {tab === 'points' && <PointsTab subject={subject} snack={snack} startAdding={autoAdd && initialTab === 'points'} />}
          {tab === 'settings' && <SettingsTab subject={subject} />}
        </Animated.View>
        <View style={{ height: snack.state ? 64 : 0 }} />
      </Screen>
      <Snackbar snack={snack} />
    </View>
  );
}

/** Duża liczba z mniejszym, wyszarzonym mianownikiem, np. 18 / 30. */
function BigFraction({ value, of }: { value: string; of?: string }) {
  return (
    <View className="flex-row items-baseline">
      <AppText variant="number" className="text-[44px] leading-[50px]">
        {value}
      </AppText>
      {of !== undefined && (
        <AppText variant="section" weight="number" tone="muted">
          {' '}/ {of}
        </AppText>
      )}
    </View>
  );
}

function Overview({ summary }: { summary: SubjectSummary }) {
  const c = useColors();
  const { points: p, grades: g, absences: a } = summary;
  const scoreLevel =
    summary.scoreStatus === 'impossible' || summary.scoreStatus === 'danger'
      ? 'danger'
      : summary.scoreStatus === 'warning'
        ? 'warning'
        : 'ok';
  // zielony tylko przy zaliczeniu; w trakcie i bez zagrożenia – szary
  const captionColor = scoreLevel === 'ok' && summary.scoreStatus !== 'passed' ? c.muted : c.level[scoreLevel].fg;
  const required =
    summary.required.failed.length > 0 || summary.required.pending.length > 0 ? (
      <AppText
        variant="caption"
        style={{ color: summary.required.failed.length > 0 ? c.level.danger.fg : c.muted }}
      >
        {summary.required.failed.length > 0
          ? `Do poprawy: ${summary.required.failed.join(', ')}`
          : `Obowiązkowe przed nami: ${summary.required.pending.join(', ')}`}
      </AppText>
    ) : null;
  return (
    <>
      {summary.mode === 'grades' && g.status !== 'none' && (
        <Card className="gap-2">
          <AppText variant="caption" tone="muted">
            Średnia ocen
          </AppText>
          <BigFraction value={g.average !== null ? formatNumber(g.average) : '–'} />
          <ProgressBar
            value={g.average !== null ? gradeFraction(g.average) : 0}
            marker={gradeFraction(g.target)}
            color={c.level[scoreLevel].bar}
            accessibilityLabel={`Średnia ${g.average !== null ? formatNumber(g.average) : 'brak'}, potrzeba ${formatNumber(g.target)}`}
          />
          <AppText variant="caption" style={{ color: captionColor }}>
            Potrzeba: {formatNumber(g.target)} · ocen wpisanych {g.gradedCount} z {g.count}
          </AppText>
          {required}
        </Card>
      )}
      {summary.mode === 'points' && p.status !== 'none' && (
        <Card className="gap-2">
          <AppText variant="caption" tone="muted">
            Punkty
          </AppText>
          <BigFraction value={formatNumber(p.earned)} of={formatNumber(p.total)} />
          <ProgressBar
            value={p.earned / p.total}
            marker={p.threshold / p.total}
            color={c.level[scoreLevel].bar}
            accessibilityLabel={`Punkty ${formatNumber(p.earned)} z ${formatNumber(p.total)}`}
          />
          <AppText variant="caption" style={{ color: captionColor }}>
            Próg: {formatNumber(p.threshold)} pkt ·{' '}
            {p.remaining > 0 ? `do zdobycia jeszcze ${formatNumber(p.remaining)} pkt` : 'wszystkie zaliczenia już się odbyły'}
          </AppText>
          {required}
        </Card>
      )}
      <Card className="gap-2">
        <AppText variant="caption" tone="muted">
          Nieobecności
        </AppText>
        <BigFraction value={String(a.count)} of={String(a.limit)} />
        <ProgressBar
          value={a.limit > 0 ? a.count / a.limit : a.count > 0 ? 1 : 0}
          color={c.level[a.level].bar}
          accessibilityLabel={`Nieobecności ${a.count} z ${a.limit}`}
        />
        {/* gdy nie ma punktów ani ocen, informacja o obowiązkowych zostaje tutaj */}
        {!((summary.mode === 'grades' && g.status !== 'none') || (summary.mode === 'points' && p.status !== 'none')) && required}
      </Card>
    </>
  );
}

// ---------- Nieobecności ----------

function AbsencesTab({
  subject,
  snack,
  startAdding = false,
}: {
  subject: SubjectWithData;
  snack: ReturnType<typeof useSnackbar>;
  startAdding?: boolean;
}) {
  const c = useColors();
  const [adding, setAdding] = useState(startAdding);
  const [date, setDate] = useState(todayISO());

  async function confirmAdd() {
    const newId = await recordAbsence(subject, date);
    setAdding(false);
    snack.show(`Dodano nieobecność: ${formatDateWithWeekday(date)}`, 'Cofnij', () => deleteAbsence(newId));
  }

  async function remove(id: number, iso: string) {
    if (await confirmAsync('Usunąć nieobecność?', formatDateWithWeekday(iso))) deleteAbsence(id);
  }

  return (
    <>
      {adding ? (
        <Card className="gap-4">
          <AppText variant="heading">Kiedy?</AppText>
          <DateStepper value={date} onChange={setDate} />
          <View className="flex-row gap-2">
            <Button label="Anuluj" variant="ghost" className="flex-1" onPress={() => setAdding(false)} />
            <Button label="Dodaj" icon="checkmark" className="flex-1" onPress={confirmAdd} />
          </View>
        </Card>
      ) : (
        <Button
          label="Dodaj nieobecność"
          icon="add"
          variant="secondary"
          onPress={() => {
            setDate(todayISO());
            setAdding(true);
          }}
        />
      )}

      {/* zwykła podpowiedź – Kostek jest już na górze ekranu, drugi raz go nie pokazujemy */}
      {!adding && (
        <AppText variant="label" tone="muted" className="px-1">
          {absencesTabLine(summarizeAbsences(subject.absences, subject.absenceLimit)).text}
        </AppText>
      )}

      {subject.absences.map((a) => (
        <Card key={a.id} className="flex-row items-center gap-2 rounded-item py-2 pl-2 pr-1">
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: a.madeUp }}
            aria-checked={a.madeUp}
            accessibilityLabel={`${formatDateWithWeekday(a.date)}, odrobione`}
            onPress={() => markAbsenceMadeUp(a, subject, !a.madeUp)}
            className="min-h-[48px] flex-1 flex-row items-center gap-3 rounded-xl px-2 active:bg-line dark:active:bg-line-dark"
          >
            <Ionicons
              name={a.madeUp ? 'checkmark-circle' : 'ellipse-outline'}
              size={28}
              color={a.madeUp ? c.level.ok.bar : c.muted}
            />
            <View className="flex-1">
              <AppText variant="label">{formatDateWithWeekday(a.date)}</AppText>
              <AppText variant="caption" style={{ color: a.madeUp ? c.level.ok.fg : c.level.warning.fg }}>
                {a.madeUp ? 'odrobione' : 'do odrobienia – dotknij, gdy odrobisz'}
              </AppText>
            </View>
          </Pressable>
          <IconButton icon="trash-outline" tone="muted" label="Usuń nieobecność" onPress={() => remove(a.id, a.date)} />
        </Card>
      ))}
    </>
  );
}

// ---------- Punkty ----------

function PointsTab({
  subject,
  snack,
  startAdding = false,
}: {
  subject: SubjectWithData;
  snack: ReturnType<typeof useSnackbar>;
  startAdding?: boolean;
}) {
  const grades = subject.gradingMode === 'grades';
  const [adding, setAdding] = useState(false);
  const [quick, setQuick] = useState(startAdding);
  const { data: events } = useLiveQuery(listEvents);
  // pozycja punktowa → najbliższy połączony wpis w kalendarzu
  const eventByAssessment = useMemo(() => {
    const map = new Map<number, { id: number; date: string }>();
    for (const e of events ?? []) if (e.assessmentId !== null && !map.has(e.assessmentId)) map.set(e.assessmentId, e);
    return map;
  }, [events]);

  const groups = useMemo(() => {
    const map = new Map<string, Assessment[]>();
    for (const a of subject.assessments) {
      if (!map.has(a.category)) map.set(a.category, []);
      map.get(a.category)!.push(a);
    }
    return [...map.entries()];
  }, [subject.assessments]);

  async function remove(a: Assessment) {
    if (await confirmAsync(`Usunąć „${a.name}”?`, grades ? 'Ta pozycja zniknie z ocen.' : 'Ta pozycja zniknie z punktacji.'))
      deleteAssessment(a.id);
  }

  return (
    <>
      {quick ? (
        <QuickScore
          subject={subject}
          onCancel={() => setQuick(false)}
          onDone={({ message, undo }) => {
            setQuick(false);
            snack.show(message, 'Cofnij', undo);
          }}
        />
      ) : (
        <Button
          label={grades ? 'Dodaj ocenę' : 'Dodaj punkty'}
          icon="add"
          variant="secondary"
          onPress={() => setQuick(true)}
        />
      )}
      {subject.assessments.length > 0 && (
        <AppText variant="caption" tone="muted">
          {grades
            ? 'Wpisz ocenę (2–5), gdy ją poznasz. Puste pole = jeszcze się nie odbyło. „⋯” – oznacz, co musi być zaliczone.'
            : 'Wpisz wynik, gdy go poznasz. Puste pole = zaliczenie jeszcze się nie odbyło. „⋯” – oznacz, co musi być zaliczone.'}
        </AppText>
      )}
      {groups.map(([category, items]) => {
        const earned = items.reduce((s, a) => s + (effectiveScore(a) ?? 0), 0);
        const max = items.reduce((s, a) => s + a.maxPoints, 0);
        const graded = items.filter((a) => effectiveScore(a) !== null);
        const header = grades
          ? graded.length
            ? `śr. ${formatNumber(Math.round((earned / graded.length) * 100) / 100)}`
            : 'brak ocen'
          : `${formatNumber(earned)} / ${formatNumber(max)} pkt`;
        return (
          <Card key={category} className="gap-1 px-4">
            <View className="flex-row items-center justify-between px-1 pb-1">
              <AppText variant="heading">{category}</AppText>
              <AppText variant="caption" weight="bold" tone="muted">
                {header}
              </AppText>
            </View>
            {items.map((a) => (
              <ScoreRow
                key={a.id}
                assessment={a}
                mode={subject.gradingMode}
                passPercent={subject.passPercent}
                subjectName={subject.name}
                onDelete={() => remove(a)}
                eventDate={eventByAssessment.get(a.id)?.date ?? null}
                onPressDate={() => {
                  const ev = eventByAssessment.get(a.id);
                  if (ev) router.push({ pathname: '/event/[id]', params: { id: String(ev.id) } });
                  else
                    router.push({
                      pathname: '/event/new',
                      params: { subjectId: String(subject.id), assessmentId: String(a.id) },
                    });
                }}
              />
            ))}
          </Card>
        );
      })}

      {adding ? (
        <AddAssessmentForm
          mode={subject.gradingMode}
          categories={groups.map(([c]) => c)}
          onCancel={() => setAdding(false)}
          onAdd={async (input) => {
            await addAssessment(subject.id, input);
            setAdding(false);
          }}
        />
      ) : (
        <Button label="Dodaj pozycję" icon="add" variant="secondary" onPress={() => setAdding(true)} />
      )}
    </>
  );
}


function AddAssessmentForm({
  mode,
  categories,
  onAdd,
  onCancel,
}: {
  mode: GradingMode;
  categories: string[];
  onAdd: (input: { category: string; name: string; maxPoints: number; required: boolean }) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState(categories[0] ?? '');
  const [name, setName] = useState('');
  const [max, setMax] = useState(5);
  const [required, setRequired] = useState(false);
  const chosen = category.trim();

  return (
    <Card className="gap-4">
      <AppText variant="heading">Nowa pozycja</AppText>
      {categories.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {categories.map((c) => (
            <Chip key={c} label={c} selected={chosen === c} onPress={() => setCategory(c)} />
          ))}
        </View>
      )}
      <TextField label="Grupa" placeholder="np. Kolokwia" value={category} onChangeText={setCategory} maxLength={30} />
      <TextField label="Nazwa" placeholder="np. Kolokwium poprawkowe" value={name} onChangeText={setName} maxLength={40} />
      {mode === 'points' && (
        <View className="gap-1">
          <AppText variant="caption" tone="muted">
            Maksymalnie punktów
          </AppText>
          <Stepper size="compact" value={max} onChange={setMax} min={0.5} max={200} step={max >= 10 ? 5 : 1} label="Maksymalnie punktów" />
        </View>
      )}
      <SwitchRow
        label="Musi być zaliczone"
        hint="Bez tego nie zaliczysz przedmiotu."
        value={required}
        onChange={setRequired}
      />
      <View className="flex-row gap-2">
        <Button label="Anuluj" variant="ghost" className="flex-1" onPress={onCancel} />
        <Button
          label="Dodaj"
          icon="checkmark"
          className="flex-1"
          disabled={!chosen || !name.trim()}
          onPress={() => onAdd({ category: chosen, name: name.trim(), maxPoints: mode === 'grades' ? MAX_GRADE : max, required })}
        />
      </View>
    </Card>
  );
}

// ---------- Ustawienia ----------

function SettingsTab({ subject }: { subject: SubjectWithData }) {
  const grades = subject.gradingMode === 'grades';

  async function changeMode(mode: GradingMode) {
    if (mode === subject.gradingMode) return;
    const hasScores = subject.assessments.some((a) => effectiveScore(a) !== null);
    if (hasScores) {
      const ok = await confirmAsync(
        mode === 'grades' ? 'Liczyć z ocen zamiast z punktów?' : 'Liczyć z punktów zamiast z ocen?',
        'Wpisane wyniki zostaną wyczyszczone, bo punkty i oceny to inne liczby. Pozycje i terminy zostają.',
      );
      if (!ok) return;
    }
    await setGradingMode(subject.id, mode);
  }

  async function confirmDelete() {
    const ok = await confirmAsync(
      `Usunąć przedmiot ${subject.name}?`,
      'Znikną też wszystkie jego nieobecności i punkty. Tego nie da się cofnąć.',
    );
    if (!ok) return;
    await deleteSubject(subject.id);
    router.back();
  }

  return (
    <>
      <Card className="gap-3">
        <AppText variant="heading">Limit nieobecności</AppText>
        <Stepper
          value={subject.absenceLimit}
          onChange={(v) => updateSubject(subject.id, { absenceLimit: v })}
          min={0}
          max={30}
          label="Limit nieobecności"
        />
      </Card>
      <Card className="gap-3">
        <AppText variant="heading">Jak liczyć zaliczenie?</AppText>
        <SegmentedControl
          value={subject.gradingMode}
          onChange={changeMode}
          options={[
            { value: 'points', label: 'Punkty' },
            { value: 'grades', label: 'Średnia ocen' },
          ]}
        />
      </Card>
      {grades ? (
        <Card className="gap-3">
          <AppText variant="heading">Minimalna średnia</AppText>
          <Stepper
            value={subject.passGrade}
            onChange={(v) => updateSubject(subject.id, { passGrade: v })}
            min={2.5}
            max={5}
            step={0.5}
            label="Minimalna średnia"
          />
          <AppText variant="caption" tone="muted">
            Średnia arytmetyczna wszystkich ocen. Pojedyncza ocena jest zaliczona od 3.
          </AppText>
        </Card>
      ) : (
        <Card className="gap-3">
          <AppText variant="heading">Próg zaliczenia</AppText>
          <Stepper
            value={subject.passPercent}
            onChange={(v) => updateSubject(subject.id, { passPercent: v })}
            min={1}
            max={100}
            suffix="%"
            label="Próg zaliczenia"
          />
          <AppText variant="caption" tone="muted">
            Ten sam próg dotyczy pozycji, które muszą być zaliczone.
          </AppText>
        </Card>
      )}
      <Button label="Usuń przedmiot" icon="trash-outline" variant="danger" onPress={confirmDelete} />
    </>
  );
}
