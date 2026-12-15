import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { setAssessmentScore } from '@/db/subjects';
import { formatNumber, parseScore } from '@/lib/calc';
import { countdown } from '@/lib/events';
import type { Assessment } from '@/lib/types';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

import { AppText } from './ui/AppText';
import { IconButton } from './ui/Button';

/**
 * Wiersz pozycji punktowej z polem na wynik.
 * `eventDate` – termin z kalendarza (jeśli połączony); `onPressDate` otwiera wpis albo dodaje termin.
 */
export function ScoreRow({
  assessment: a,
  onDelete,
  eventDate,
  onPressDate,
}: {
  assessment: Assessment;
  onDelete?: () => void;
  eventDate?: string | null;
  onPressDate?: () => void;
}) {
  const db = useSQLiteContext();
  const c = useColors();
  const [text, setText] = useState(a.score === null ? '' : formatNumber(a.score));
  const [error, setError] = useState<string | null>(null);

  // Gdy wynik zmieni się z zewnątrz, odśwież pole.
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

  const dateLabel = eventDate
    ? `📅 ${countdown(eventDate).label}`
    : a.score === null && onPressDate
      ? '+ dodaj termin'
      : null;

  return (
    <View className="gap-0.5">
      <View className="min-h-[52px] flex-row items-center gap-2 pl-1">
        <Pressable
          className="min-h-[44px] flex-1 justify-center"
          disabled={!onPressDate || !dateLabel}
          onPress={onPressDate}
          accessibilityRole={onPressDate && dateLabel ? 'button' : undefined}
          accessibilityLabel={dateLabel ? `${a.name}, ${eventDate ? `termin ${countdown(eventDate).label}` : 'dodaj termin do kalendarza'}` : a.name}
        >
          <AppText variant="label" numberOfLines={1}>
            {a.name}
          </AppText>
          {dateLabel && (
            <AppText variant="caption" tone={eventDate ? 'muted' : 'accent'}>
              {dateLabel}
            </AppText>
          )}
        </Pressable>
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
        {onDelete && <IconButton icon="close-circle-outline" tone="muted" label={`Usuń ${a.name}`} onPress={onDelete} />}
      </View>
      {error && (
        <AppText variant="caption" className="pl-1" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      )}
    </View>
  );
}
