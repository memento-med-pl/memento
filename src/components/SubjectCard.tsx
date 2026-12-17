import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { formatNumber, gradeFraction, type SubjectSummary } from '@/lib/calc';
import { neededGradeLabel } from '@/lib/messages';
import { useColors } from '@/theme/colors';

import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { ProgressBar } from './ui/ProgressBar';
import { StatusPill } from './ui/StatusPill';

/** Krótki opis stanu punktów pod paskiem. */
function pointsCaption(s: SubjectSummary): string {
  const p = s.points;
  if (s.required.failed.length > 0) return 'do poprawy';
  switch (s.scoreStatus) {
    case 'none':
      return 'brak zaliczeń punktowych';
    case 'passed':
      return 'zaliczone';
    case 'impossible':
      return 'nie da się z samych punktów';
    default:
      return p.missing > 0 ? `brakuje ${formatNumber(p.missing)} pkt` : 'zostało obowiązkowe';
  }
}

function gradesCaption(s: SubjectSummary): string {
  const g = s.grades;
  if (s.required.failed.length > 0) return 'do poprawy';
  switch (s.scoreStatus) {
    case 'passed':
      return 'zaliczone';
    case 'impossible':
      return `poniżej ${formatNumber(g.target)}`;
    default:
      return g.neededAverage !== null && g.status !== 'passed'
        ? neededGradeLabel(g.neededAverage, true)
        : 'zostało obowiązkowe';
  }
}

function absenceCaption(s: SubjectSummary): string {
  const a = s.absences;
  if (a.count > a.limit) return a.notMadeUp > 0 ? 'ponad limit' : 'ponad limit · odrobione';
  if (a.notMadeUp > 0) return `do odrobienia: ${a.notMadeUp}`;
  if (a.count > 0 && a.count >= a.limit) return 'limit wykorzystany';
  return a.limit === 0 ? 'bez nieobecności' : `można jeszcze ${a.left}`;
}

export function SubjectCard({
  name,
  summary,
  onPress,
  onAddAbsence,
  onAddScore,
  scoreOpen = false,
  children,
}: {
  name: string;
  summary: SubjectSummary;
  onPress: () => void;
  onAddAbsence: () => void;
  /** „+ ocena” / „+ punkty” – otwiera szybkie wpisywanie (children). */
  onAddScore?: () => void;
  scoreOpen?: boolean;
  /** Panel szybkiego wpisywania, pokazywany pod przyciskami. */
  children?: ReactNode;
}) {
  const c = useColors();
  const { points: p, grades: g, absences: a, level } = summary;
  // zielony napis tylko przy „zaliczone”; spokojny stan w trakcie – szary (np. „brakuje 31 pkt” nie na zielono)
  const absColor = a.level === 'ok' ? c.muted : c.level[a.level].fg;
  const absBar = c.level[a.level].bar;
  const st = summary.scoreStatus;
  const ptsLevel =
    summary.required.failed.length > 0 || st === 'impossible' || st === 'danger' ? 'danger' : st === 'warning' ? 'warning' : 'ok';
  const ptsColor = ptsLevel === 'ok' && st !== 'passed' ? c.muted : c.level[ptsLevel].fg;
  const ptsBar = c.level[ptsLevel].bar;

  return (
    <View className="overflow-hidden rounded-card bg-surface dark:bg-surface-dark">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${name}, status: ${level === 'ok' ? 'spokojnie' : level === 'warning' ? 'uwaga' : 'zagrożony'}`}
        accessibilityHint="Otwiera szczegóły przedmiotu"
        className="gap-4 px-[18px] pb-3 pt-[18px] active:opacity-80"
      >
        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="section" numberOfLines={2} className="flex-1">
            {name}
          </AppText>
          <StatusPill level={level} />
        </View>

        <View className="gap-1.5">
          <View className="flex-row justify-between">
            <AppText variant="caption" tone="muted" weight="semibold">
              Nieobecności
            </AppText>
            <AppText variant="caption" weight="bold">
              {a.count} / {a.limit} · <AppText variant="caption" style={{ color: absColor }}>{absenceCaption(summary)}</AppText>
            </AppText>
          </View>
          <ProgressBar
            value={a.limit > 0 ? a.count / a.limit : a.count > 0 ? 1 : 0}
            color={absBar}
            accessibilityLabel={`Nieobecności ${a.count} z ${a.limit}`}
          />
        </View>

        {summary.mode === 'grades' && g.status !== 'none' && (
          <View className="gap-1.5">
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted" weight="semibold">
                Średnia
              </AppText>
              <AppText variant="caption" weight="bold">
                {g.average !== null ? formatNumber(g.average) : '–'} ·{' '}
                <AppText variant="caption" style={{ color: ptsColor }}>
                  {gradesCaption(summary)}
                </AppText>
              </AppText>
            </View>
            <ProgressBar
              value={g.average !== null ? gradeFraction(g.average) : 0}
              marker={gradeFraction(g.target)}
              color={ptsBar}
              accessibilityLabel={`Średnia ${g.average !== null ? formatNumber(g.average) : 'brak ocen'}, potrzeba ${formatNumber(g.target)}`}
            />
          </View>
        )}

        {summary.mode === 'points' && p.status !== 'none' && (
          <View className="gap-1.5">
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted" weight="semibold">
                Punkty
              </AppText>
              <AppText variant="caption" weight="bold">
                {formatNumber(p.earned)} / {formatNumber(p.total)} ·{' '}
                <AppText variant="caption" style={{ color: ptsColor }}>
                  {pointsCaption(summary)}
                </AppText>
              </AppText>
            </View>
            <ProgressBar
              value={p.total > 0 ? p.earned / p.total : 0}
              marker={p.total > 0 ? p.threshold / p.total : undefined}
              color={ptsBar}
              accessibilityLabel={`Punkty ${formatNumber(p.earned)} z ${formatNumber(p.total)}, próg ${formatNumber(p.threshold)}`}
            />
          </View>
        )}

      </Pressable>
      <View className="gap-3 px-[18px] pb-[18px]">
        <View className="flex-row flex-wrap gap-2">
          <Button
            label="nieobecność"
            icon="add"
            variant="secondary"
            size="compact"
            onPress={onAddAbsence}
            accessibilityLabel="Dodaj nieobecność"
            accessibilityHint={`Dodaje dzisiejszą nieobecność z przedmiotu ${name}`}
          />
          {onAddScore && (
            <Button
              label={summary.mode === 'grades' ? 'ocena' : 'punkty'}
              icon={scoreOpen ? 'chevron-up' : 'add'}
              variant="secondary"
              size="compact"
              onPress={onAddScore}
              accessibilityLabel={summary.mode === 'grades' ? 'Dodaj ocenę' : 'Dodaj punkty'}
              accessibilityHint={`Szybkie wpisanie wyniku z przedmiotu ${name}`}
            />
          )}
        </View>
        {children}
      </View>
    </View>
  );
}
