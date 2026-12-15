import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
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
import { TextField } from '@/components/ui/TextField';
import {
  addAbsence,
  addAssessment,
  deleteAbsence,
  deleteAssessment,
  deleteSubject,
  getSubjectWithData,
  setAbsenceMadeUp,
  setAssessmentScore,
  updateSubject,
  type SubjectWithData,
} from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { formatNumber, parseScore, summarizeSubject, type SubjectSummary } from '@/lib/calc';
import { formatDateWithWeekday, todayISO } from '@/lib/dates';
import { subjectLine } from '@/lib/messages';
import type { Assessment } from '@/lib/types';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';
import { enterUp } from '@/theme/motion';

type Tab = 'absences' | 'points' | 'settings';

export function SubjectDetailScreen({ id }: { id: number }) {
  const settings = useAppSettings();
  const { data: subject, loading } = useLiveQuery((db) => getSubjectWithData(db, id), [id]);
  const [tab, setTab] = useState<Tab>('points');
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

  const line = subjectLine(subject.name, summary, settings?.userName);

  return (
    <View className="flex-1">
      <Screen header={<ScreenHeader title={subject.name} right={<View className="pr-3"><StatusPill level={summary.level} /></View>} />}>
        <KostekSays mood={line.mood} text={line.text} size={84} />
        <Overview summary={summary} />
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'points', label: 'Punkty' },
            { value: 'absences', label: 'Nieobecności' },
            { value: 'settings', label: 'Ustawienia' },
          ]}
        />
        <Animated.View key={tab} entering={enterUp(0)} className="gap-3">
          {tab === 'absences' && <AbsencesTab subject={subject} snack={snack} />}
          {tab === 'points' && <PointsTab subject={subject} />}
          {tab === 'settings' && <SettingsTab subject={subject} />}
        </Animated.View>
        <View style={{ height: snack.state ? 64 : 0 }} />
      </Screen>
      <Snackbar snack={snack} />
    </View>
  );
}

function Overview({ summary }: { summary: SubjectSummary }) {
  const c = useColors();
  const { points: p, absences: a } = summary;
  return (
    <Card className="gap-4">
      <View className="gap-1.5">
        <View className="flex-row justify-between">
          <AppText variant="label">Nieobecności</AppText>
          <AppText variant="label">
            {a.count} / {a.limit}
          </AppText>
        </View>
        <ProgressBar
          value={a.limit > 0 ? a.count / a.limit : a.count > 0 ? 1 : 0}
          color={c.level[a.level].fg}
          accessibilityLabel={`Nieobecności ${a.count} z ${a.limit}`}
        />
      </View>
      {p.status !== 'none' && (
        <View className="gap-1.5">
          <View className="flex-row justify-between">
            <AppText variant="label">Punkty</AppText>
            <AppText variant="label">
              {formatNumber(p.earned)} / {formatNumber(p.total)}
            </AppText>
          </View>
          <ProgressBar
            value={p.earned / p.total}
            marker={p.threshold / p.total}
            color={
              p.status === 'impossible' || p.status === 'danger'
                ? c.level.danger.fg
                : p.status === 'warning'
                  ? c.level.warning.fg
                  : c.level.ok.fg
            }
            accessibilityLabel={`Punkty ${formatNumber(p.earned)} z ${formatNumber(p.total)}`}
          />
          <AppText variant="caption" tone="muted">
            Próg: {formatNumber(p.threshold)} pkt · do zdobycia jeszcze {formatNumber(p.remaining)} pkt
          </AppText>
        </View>
      )}
    </Card>
  );
}

// ---------- Nieobecności ----------

function AbsencesTab({ subject, snack }: { subject: SubjectWithData; snack: ReturnType<typeof useSnackbar> }) {
  const db = useSQLiteContext();
  const c = useColors();
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(todayISO());

  async function confirmAdd() {
    const newId = await addAbsence(db, subject.id, date);
    setAdding(false);
    snack.show(`Dodano nieobecność: ${formatDateWithWeekday(date)}`, 'Cofnij', () => deleteAbsence(db, newId));
  }

  function remove(id: number, iso: string) {
    Alert.alert('Usunąć nieobecność?', formatDateWithWeekday(iso), [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => deleteAbsence(db, id) },
    ]);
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

      {subject.absences.length === 0 && !adding && (
        <AppText tone="muted" className="text-center">
          Brak nieobecności. Tak trzymaj!
        </AppText>
      )}

      {subject.absences.map((a) => (
        <Card key={a.id} className="flex-row items-center gap-2 py-2 pl-2 pr-1">
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: a.madeUp }}
            accessibilityLabel={`${formatDateWithWeekday(a.date)}, odrobione`}
            onPress={() => setAbsenceMadeUp(db, a.id, !a.madeUp)}
            className="min-h-[48px] flex-1 flex-row items-center gap-3 rounded-xl px-2 active:bg-line dark:active:bg-line-dark"
          >
            <Ionicons
              name={a.madeUp ? 'checkmark-circle' : 'ellipse-outline'}
              size={28}
              color={a.madeUp ? c.level.ok.fg : c.muted}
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

function PointsTab({ subject }: { subject: SubjectWithData }) {
  const db = useSQLiteContext();
  const [adding, setAdding] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, Assessment[]>();
    for (const a of subject.assessments) {
      if (!map.has(a.category)) map.set(a.category, []);
      map.get(a.category)!.push(a);
    }
    return [...map.entries()];
  }, [subject.assessments]);

  function remove(a: Assessment) {
    Alert.alert(`Usunąć „${a.name}”?`, 'Ta pozycja zniknie z punktacji.', [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => deleteAssessment(db, a.id) },
    ]);
  }

  return (
    <>
      {subject.assessments.length > 0 && (
        <AppText variant="caption" tone="muted">
          Wpisz wynik, gdy go poznasz. Puste pole = zaliczenie jeszcze się nie odbyło.
        </AppText>
      )}
      {groups.map(([category, items]) => {
        const earned = items.reduce((s, a) => s + (a.score ?? 0), 0);
        const max = items.reduce((s, a) => s + a.maxPoints, 0);
        return (
          <Card key={category} className="gap-1 px-3">
            <View className="flex-row items-center justify-between px-1 pb-1">
              <AppText variant="heading">{category}</AppText>
              <AppText variant="caption" tone="muted">
                {formatNumber(earned)} / {formatNumber(max)} pkt
              </AppText>
            </View>
            {items.map((a) => (
              <ScoreRow key={a.id} assessment={a} onDelete={() => remove(a)} />
            ))}
          </Card>
        );
      })}

      {adding ? (
        <AddAssessmentForm
          categories={groups.map(([c]) => c)}
          onCancel={() => setAdding(false)}
          onAdd={async (input) => {
            await addAssessment(db, subject.id, input);
            setAdding(false);
          }}
        />
      ) : (
        <Button label="Dodaj pozycję" icon="add" variant="secondary" onPress={() => setAdding(true)} />
      )}
    </>
  );
}

function ScoreRow({ assessment: a, onDelete }: { assessment: Assessment; onDelete: () => void }) {
  const db = useSQLiteContext();
  const c = useColors();
  const [text, setText] = useState(a.score === null ? '' : formatNumber(a.score));
  const [error, setError] = useState<string | null>(null);

  // Gdy wynik zmieni się z zewnątrz (np. cofnięcie), odśwież pole.
  useEffect(() => {
    setText(a.score === null ? '' : formatNumber(a.score));
  }, [a.score]);

  function commit() {
    const parsed = parseScore(text);
    if (parsed === 'invalid') {
      setError('Wpisz liczbę, np. 4,5');
      return;
    }
    if (parsed !== null && parsed > a.maxPoints) {
      setError(`Maksymalnie ${formatNumber(a.maxPoints)} pkt`);
      return;
    }
    setError(null);
    if (parsed !== a.score) setAssessmentScore(db, a.id, parsed);
  }

  return (
    <View className="gap-0.5">
      <View className="min-h-[52px] flex-row items-center gap-2 pl-1">
        <AppText variant="label" className="flex-1" numberOfLines={1}>
          {a.name}
        </AppText>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            if (error) setError(null);
          }}
          onEndEditing={commit}
          keyboardType="decimal-pad"
          returnKeyType="done"
          placeholder="–"
          placeholderTextColor={c.muted}
          accessibilityLabel={`${a.name}, wynik na ${formatNumber(a.maxPoints)} punktów`}
          className={`h-11 w-[68px] rounded-xl border text-center text-[17px] text-ink dark:text-ink-dark ${
            error
              ? 'border-danger'
              : a.score === null
                ? 'border-line bg-canvas dark:border-line-dark dark:bg-canvas-dark'
                : 'border-accent/40 bg-accent-soft dark:bg-accent-soft-dark'
          }`}
          style={{ fontFamily: FONT.bold }}
        />
        <AppText variant="caption" tone="muted" className="w-[54px]">
          / {formatNumber(a.maxPoints)} pkt
        </AppText>
        <IconButton icon="close-circle-outline" tone="muted" label={`Usuń ${a.name}`} onPress={onDelete} />
      </View>
      {error && (
        <AppText variant="caption" className="pl-1" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      )}
    </View>
  );
}

function AddAssessmentForm({
  categories,
  onAdd,
  onCancel,
}: {
  categories: string[];
  onAdd: (input: { category: string; name: string; maxPoints: number }) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState(categories[0] ?? '');
  const [name, setName] = useState('');
  const [max, setMax] = useState(5);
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
      <View className="gap-1">
        <AppText variant="caption" tone="muted">
          Maksymalnie punktów
        </AppText>
        <Stepper size="compact" value={max} onChange={setMax} min={0.5} max={200} step={max >= 10 ? 5 : 1} label="Maksymalnie punktów" />
      </View>
      <View className="flex-row gap-2">
        <Button label="Anuluj" variant="ghost" className="flex-1" onPress={onCancel} />
        <Button
          label="Dodaj"
          icon="checkmark"
          className="flex-1"
          disabled={!chosen || !name.trim()}
          onPress={() => onAdd({ category: chosen, name: name.trim(), maxPoints: max })}
        />
      </View>
    </Card>
  );
}

// ---------- Ustawienia ----------

function SettingsTab({ subject }: { subject: SubjectWithData }) {
  const db = useSQLiteContext();

  function confirmDelete() {
    Alert.alert(
      `Usunąć przedmiot ${subject.name}?`,
      'Znikną też wszystkie jego nieobecności i punkty. Tego nie da się cofnąć.',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń',
          style: 'destructive',
          onPress: async () => {
            await deleteSubject(db, subject.id);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <>
      <Card className="gap-3">
        <AppText variant="heading">Limit nieobecności</AppText>
        <Stepper
          value={subject.absenceLimit}
          onChange={(v) => updateSubject(db, subject.id, { absenceLimit: v })}
          min={0}
          max={30}
          label="Limit nieobecności"
        />
      </Card>
      <Card className="gap-3">
        <AppText variant="heading">Próg zaliczenia</AppText>
        <Stepper
          value={subject.passPercent}
          onChange={(v) => updateSubject(db, subject.id, { passPercent: v })}
          min={1}
          max={100}
          suffix="%"
          label="Próg zaliczenia"
        />
      </Card>
      <Button label="Usuń przedmiot" icon="trash-outline" variant="danger" onPress={confirmDelete} />
    </>
  );
}
