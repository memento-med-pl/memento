// Szybkie wpisanie oceny / wyniku – bez wchodzenia w szczegóły przedmiotu.
// Oceny: wybierasz pozycję i stukasz w ocenę (zapis od razu).
// Punkty: wybierasz pozycję, wpisujesz liczbę, „Zapisz”.
// Nowa pozycja: najpierw rodzaj (wejściówka, kolokwium, egzamin…), nazwa podpowiada się sama.

import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { addAssessment, deleteAssessment, getSubjectWithData, setAssessmentScore, type SubjectWithData } from '@/db/subjects';
import { recordScore } from '@/services/scoring';
import { formatNumber, parseScore } from '@/lib/calc';
import { scoreKinds } from '@/lib/components';
import { GRADES, MAX_GRADE, type Assessment } from '@/lib/types';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { TextField } from './ui/TextField';

const NEW = -1;

export type QuickScoreResult = { message: string; undo: () => void };

export function QuickScore({
  subject,
  onDone,
  onCancel,
}: {
  subject: SubjectWithData;
  onDone: (r: QuickScoreResult) => void;
  onCancel: () => void;
}) {
  const c = useColors();
  const grades = subject.gradingMode === 'grades';
  const pending = useMemo(() => subject.assessments.filter((a) => a.score === null), [subject.assessments]);
  const [chosen, setChosen] = useState<number>(pending[0]?.id ?? NEW);
  const kinds = useMemo(() => scoreKinds(subject.assessments), [subject.assessments]);
  const [kindIndex, setKindIndex] = useState(0);
  const kind = kinds[kindIndex] ?? kinds[0];
  const [newName, setNewName] = useState('');
  const [newMax, setNewMax] = useState(String(kinds[0]?.defaultMax ?? 10));
  const [points, setPoints] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pointsFocused, setPointsFocused] = useState(false);

  const item: Assessment | undefined = pending.find((a) => a.id === chosen);
  const isNew = chosen === NEW;
  const inKind = subject.assessments.filter((a) => a.category.toLowerCase() === kind.category.toLowerCase()).length;
  const defaultNewName =
    inKind === 0 && kind.category === kind.itemName ? kind.itemName : `${kind.itemName} ${inKind + 1}`;

  async function save(score: number) {
    let id = item?.id;
    let name = item?.name ?? '';
    if (isNew) {
      let max = MAX_GRADE;
      if (!grades) {
        const m = parseScore(newMax);
        if (m === null || m === 'invalid' || m <= 0) {
          setError('Podaj, na ile punktów, np. 20');
          return;
        }
        max = m;
        if (score > max) {
          setError(`Maksymalnie ${formatNumber(max)} pkt`);
          return;
        }
      }
      name = newName.trim() || defaultNewName;
      id = await addAssessment(subject.id, { category: kind.category, name, maxPoints: max });
    }
    if (id === undefined) return;
    const createdId = isNew ? id : null;
    const fresh = (await getSubjectWithData(subject.id))?.assessments.find((a) => a.id === id);
    if (fresh) await recordScore(fresh, subject, score);
    else await setAssessmentScore(id, score);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onDone({
      message: grades
        ? `${subject.name}: ${name} – ocena ${formatNumber(score)}`
        : `${subject.name}: ${name} – ${formatNumber(score)} pkt`,
      undo: () => {
        if (createdId !== null) deleteAssessment(createdId);
        else setAssessmentScore(id!, null);
      },
    });
  }

  function savePoints() {
    const v = parseScore(points);
    if (v === null || v === 'invalid') {
      setError('Wpisz liczbę punktów, np. 14,5');
      return;
    }
    if (item && v > item.maxPoints) {
      setError(`Maksymalnie ${formatNumber(item.maxPoints)} pkt`);
      return;
    }
    save(v);
  }

  return (
    <View className="gap-3 rounded-[20px] bg-canvas p-4 dark:bg-canvas-dark">
      <AppText variant="label" weight="bold">
        {grades ? 'Za co ocena?' : 'Za co punkty?'}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {pending.map((a) => (
          <Chip
            key={a.id}
            label={a.name}
            selected={chosen === a.id}
            onPress={() => {
              setChosen(a.id);
              setError(null);
            }}
          />
        ))}
        <Chip label="+ nowa" selected={isNew} onPress={() => setChosen(NEW)} />
      </ScrollView>

      {isNew && (
        <View className="gap-2">
          <AppText variant="caption" tone="muted">
            Rodzaj
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {kinds.map((k, i) => (
              <Chip
                key={k.category}
                label={k.category}
                selected={i === kindIndex}
                onPress={() => {
                  setKindIndex(i);
                  setNewName('');
                  setNewMax(String(k.defaultMax));
                  setError(null);
                }}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {isNew && (
        <View className="flex-row gap-2">
          <TextField
            className="flex-1"
            label="Nazwa"
            placeholder={defaultNewName}
            value={newName}
            onChangeText={setNewName}
            maxLength={40}
          />
          {!grades && (
            <TextField
              className="w-[96px]"
              label="Na ile pkt"
              value={newMax}
              onChangeText={setNewMax}
              keyboardType="decimal-pad"
              maxLength={5}
            />
          )}
        </View>
      )}

      {grades ? (
        <View className="gap-2">
          <AppText variant="caption" tone="muted">
            Stuknij ocenę – zapisze się od razu.
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            {GRADES.map((g) => (
              <Pressable
                key={g}
                accessibilityRole="button"
                accessibilityLabel={`Ocena ${formatNumber(g)}`}
                onPress={() => save(g)}
                className="h-12 min-w-[52px] items-center justify-center rounded-2xl border-2 px-3 active:opacity-70"
                style={{
                  backgroundColor: g < 3 ? c.level.danger.bg : g >= 4.5 ? c.level.ok.bg : c.surface,
                  borderColor: g < 3 ? c.level.danger.bar : g >= 4.5 ? c.level.ok.bar : c.field,
                }}
              >
                <AppText variant="heading" style={{ color: g < 3 ? c.level.danger.fg : g >= 4.5 ? c.level.ok.fg : c.ink }}>
                  {formatNumber(g)}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <View className="flex-row items-center gap-2">
          <TextInput
            value={points}
            onChangeText={(t) => {
              setPoints(t);
              setError(null);
            }}
            onSubmitEditing={savePoints}
            keyboardType="decimal-pad"
            returnKeyType="done"
            autoFocus
            placeholder="–"
            placeholderTextColor={c.muted}
            accessibilityLabel="Ile punktów"
            className="h-[52px] w-[84px] rounded-2xl border-2 border-field bg-surface text-center text-[18px] text-ink dark:border-field-dark dark:bg-surface-dark dark:text-ink-dark"
            onFocus={() => setPointsFocused(true)}
            onBlur={() => setPointsFocused(false)}
            // fokus – turkusowe obramowanie (zamiast obwódki przeglądarki)
            style={{ fontFamily: FONT.display, borderColor: pointsFocused ? c.accent : c.field, outlineStyle: 'none' } as object}
          />
          <AppText variant="label" tone="muted" className="flex-1">
            {item ? `/ ${formatNumber(item.maxPoints)} pkt` : isNew ? `/ ${newMax || '?'} pkt` : ''}
          </AppText>
          <Button label="Zapisz" icon="checkmark" size="compact" onPress={savePoints} />
        </View>
      )}

      {error && (
        <AppText variant="caption" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      )}
      <Button label="Anuluj" variant="ghost" size="compact" onPress={onCancel} />
    </View>
  );
}
