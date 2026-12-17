// Karta „Wpisz wyniki” na ekranie Dziś: sprawdzian już był, a wyniku jeszcze nie ma.
// Pole na wynik od razu na karcie – bez szukania przedmiotu.

import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { formatNumber, parseGrade, parseScore, retakePending } from '@/lib/calc';
import { relativeDay } from '@/lib/dates';
import type { CalendarEvent } from '@/lib/events';
import type { Assessment, Subject } from '@/lib/types';
import { recordScore } from '@/services/scoring';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

export function ScorePrompt({
  event,
  subject,
  assessment: a,
}: {
  event: CalendarEvent;
  subject: Pick<Subject, 'name' | 'gradingMode' | 'passPercent'>;
  assessment: Assessment;
}) {
  const c = useColors();
  const grades = subject.gradingMode === 'grades';
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const retake = retakePending(a);

  function save() {
    const parsed = grades ? parseGrade(text) : parseScore(text);
    if (parsed === null) {
      setError(grades ? 'Wpisz ocenę, np. 4' : 'Wpisz wynik, np. 14,5');
      return;
    }
    if (parsed === 'invalid') {
      setError(grades ? 'Ocena: 2, 3, 3,5, 4, 4,5 albo 5' : 'Wpisz liczbę, np. 4,5');
      return;
    }
    if (!grades && parsed > a.maxPoints) {
      setError(`Maksymalnie ${formatNumber(a.maxPoints)} pkt`);
      return;
    }
    setError(null);
    recordScore(a, subject, parsed);
  }

  const title = `${retake ? 'Poprawka: ' : ''}${a.name} – ${subject.name}`;
  return (
    <Card className="gap-3">
      <View className="gap-0.5">
        <AppText variant="label" weight="bold" numberOfLines={2}>
          {title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {relativeDay(event.date)} · Jak poszło? Wpisz {grades ? 'ocenę' : 'wynik'}, a przeliczę resztę.
        </AppText>
      </View>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            if (error) setError(null);
          }}
          onSubmitEditing={save}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="decimal-pad"
          returnKeyType="done"
          placeholder="–"
          placeholderTextColor={c.muted}
          accessibilityLabel={grades ? `${title}, ocena od 2 do 5` : `${title}, wynik na ${formatNumber(a.maxPoints)} punktów`}
          className="h-12 w-[72px] rounded-2xl border-2 bg-canvas text-center text-[18px] text-ink dark:bg-canvas-dark dark:text-ink-dark"
          style={{
            fontFamily: FONT.number,
            outlineStyle: 'none',
            borderColor: error ? c.level.danger.bar : focused ? c.accent : c.field,
          } as object}
        />
        <AppText variant="caption" tone="muted" className="flex-1">
          {grades ? 'ocena' : `/ ${formatNumber(a.maxPoints)} pkt`}
        </AppText>
        <Button label="Zapisz" icon="checkmark" size="compact" onPress={save} accessibilityLabel={`Zapisz wynik: ${title}`} />
      </View>
      {error && (
        <AppText variant="caption" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      )}
    </Card>
  );
}
