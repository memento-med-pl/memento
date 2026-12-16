import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { addRetake, setAssessmentRequired, undoRetake } from '@/db/subjects';
import { formatNumber, itemPassed, itemThreshold, parseGrade, parseScore, retakePending } from '@/lib/calc';
import { countdown } from '@/lib/events';
import type { Assessment, GradingMode } from '@/lib/types';
import { recordScore } from '@/services/scoring';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

import { AppText } from './ui/AppText';
import { Button, IconButton } from './ui/Button';
import { SwitchRow } from './ui/SwitchRow';

/**
 * Wiersz pozycji z polem na wynik (punkty albo ocena 2–5).
 * `eventDate` – termin z kalendarza (jeśli połączony); `onPressDate` otwiera wpis albo dodaje termin.
 * Przycisk „⋯” rozwija opcje: „Musi być zaliczone” i „Usuń”.
 */
export function ScoreRow({
  assessment: a,
  mode = 'points',
  passPercent = 60,
  subjectName = '',
  onDelete,
  eventDate,
  onPressDate,
}: {
  assessment: Assessment;
  mode?: GradingMode;
  passPercent?: number;
  subjectName?: string;
  onDelete?: () => void;
  eventDate?: string | null;
  onPressDate?: () => void;
}) {
  const c = useColors();
  const grades = mode === 'grades';
  const [text, setText] = useState(a.score === null ? '' : formatNumber(a.score));
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  // Gdy wynik zmieni się z zewnątrz, odśwież pole.
  useEffect(() => {
    setText(a.score === null ? '' : formatNumber(a.score));
  }, [a.score]);

  function commit() {
    const parsed = grades ? parseGrade(text) : parseScore(text);
    if (parsed === 'invalid') {
      setError(grades ? 'Ocena: 2, 3, 3,5, 4, 4,5 albo 5' : 'Wpisz liczbę, np. 4,5');
      return;
    }
    if (!grades && parsed !== null && parsed > a.maxPoints) {
      setError(`Maksymalnie ${formatNumber(a.maxPoints)} pkt`);
      return;
    }
    setError(null);
    if (parsed !== a.score) recordScore(a, { name: subjectName, gradingMode: mode, passPercent }, parsed);
  }

  const dateLabel = eventDate
    ? countdown(eventDate).label
    : a.score === null && onPressDate
      ? '+ dodaj termin'
      : null;

  const passed = itemPassed(a, mode, passPercent);
  const passRule = grades ? 'od 3' : `od ${formatNumber(itemThreshold(a.maxPoints, passPercent))} pkt`;
  const minimum = grades ? 'min. 3' : `min. ${formatNumber(itemThreshold(a.maxPoints, passPercent))} pkt`;
  const requiredLabel = !a.required
    ? null
    : passed === false
      ? 'do poprawy!'
      : passed
        ? 'zaliczone'
        : minimum;
  const requiredColor = passed === false ? c.level.danger.fg : passed ? c.level.ok.fg : c.muted;
  const failed = a.required && passed === false;
  const pendingRetake = retakePending(a);
  const history = a.previousScores.length
    ? `${pendingRetake ? 'poprawka · ' : ''}wcześniej: ${a.previousScores.map(formatNumber).join(', ')}`
    : null;

  return (
    <View className="gap-0.5">
      <View className="min-h-[52px] flex-row items-center gap-2 pl-1">
        <Pressable
          className="min-h-[44px] flex-1 justify-center"
          disabled={!onPressDate || !dateLabel}
          onPress={onPressDate}
          accessibilityRole={onPressDate && dateLabel ? 'button' : undefined}
          accessibilityLabel={[
            a.name,
            a.required ? `musi być zaliczone, ${requiredLabel}` : null,
            dateLabel ? (eventDate ? `termin ${countdown(eventDate).label}` : 'dodaj termin do kalendarza') : null,
          ]
            .filter(Boolean)
            .join(', ')}
        >
          <AppText variant="label" numberOfLines={1}>
            {a.name}
          </AppText>
          {requiredLabel && (
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={passed === false ? 'alert-circle' : passed ? 'checkmark-circle' : 'shield-checkmark-outline'}
                size={13}
                color={requiredColor}
              />
              <AppText variant="caption" style={{ color: requiredColor }} className="flex-1">
                {requiredLabel}
              </AppText>
            </View>
          )}
          {history && (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {history}
            </AppText>
          )}
          {dateLabel && (
            <View className="flex-row items-center gap-1">
              {/* ikona kalendarza zamiast emoji */}
              {eventDate && <Ionicons name="calendar-outline" size={13} color={c.muted} />}
              <AppText variant="caption" tone={eventDate ? 'muted' : 'accent'}>
                {dateLabel}
              </AppText>
            </View>
          )}
        </Pressable>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            if (error) setError(null);
          }}
          // onBlur działa i w przeglądarce, i na telefonie (onEndEditing – tylko na telefonie)
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onSubmitEditing={commit}
          keyboardType="decimal-pad"
          returnKeyType="done"
          placeholder="–"
          placeholderTextColor={c.muted}
          accessibilityLabel={grades ? `${a.name}, ocena od 2 do 5` : `${a.name}, wynik na ${formatNumber(a.maxPoints)} punktów`}
          className={`h-12 w-[64px] rounded-2xl border-2 text-center text-[18px] text-ink dark:text-ink-dark ${
            a.score === null ? 'bg-canvas dark:bg-canvas-dark' : 'bg-accent-soft dark:bg-accent-soft-dark'
          }`}
          // obramowanie: błąd – czerwone, fokus – turkus, wpisany wynik – jasny turkus, puste – szare
          onFocus={() => setFocused(true)}
          style={{
            fontFamily: FONT.display,
            outlineStyle: 'none',
            borderColor: error || failed ? c.level.danger.bar : focused ? c.accent : a.score === null ? c.field : c.accent + '66',
          } as object}
        />
        <AppText variant="caption" tone="muted" className={grades ? 'w-[38px]' : 'w-[54px]'}>
          {grades ? 'ocena' : `/ ${formatNumber(a.maxPoints)} pkt`}
        </AppText>
        <IconButton
          icon={open ? 'chevron-up' : 'ellipsis-horizontal'}
          tone="muted"
          label={open ? 'Zwiń opcje' : `Opcje: ${a.name}`}
          onPress={() => setOpen(!open)}
        />
      </View>
      {error && (
        <AppText variant="caption" className="pl-1" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      )}
      {failed && !open && (
        <View className="mb-1 flex-row">
          <Button label="Dodaj poprawkę" icon="refresh" variant="secondary" size="compact" onPress={() => addRetake(a.id)} />
        </View>
      )}
      {open && (
        <View className="mb-2 gap-1 rounded-2xl bg-canvas px-3 py-1 dark:bg-canvas-dark">
          <SwitchRow
            label="Musi być zaliczone"
            hint={`Bez tego nie zaliczysz przedmiotu (zaliczone ${passRule}).`}
            value={a.required}
            onChange={(v) => setAssessmentRequired(a.id, v)}
          />
          {a.score !== null && (
            <Button
              label="Dodaj poprawkę"
              icon="refresh"
              variant="secondary"
              size="compact"
              onPress={() => {
                addRetake(a.id);
                setOpen(false);
              }}
              accessibilityHint="Obecny wynik zostaje w historii, a pole czeka na wynik poprawy. Liczy się lepszy wynik."
            />
          )}
          {pendingRetake && (
            <Button label="Cofnij poprawkę" icon="arrow-undo" variant="ghost" size="compact" onPress={() => undoRetake(a.id)} />
          )}
          {onDelete && (
            <Button label={`Usuń „${a.name}”`} icon="trash-outline" variant="ghost" size="compact" onPress={onDelete} />
          )}
        </View>
      )}
    </View>
  );
}
