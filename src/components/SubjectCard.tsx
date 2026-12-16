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
  if (a.count > a.limit) return 'ponad limit';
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
  const absColor = c.level[a.level].fg;
  const st = summary.scoreStatus;
  const ptsLevel =
    summary.required.failed.length > 0 || st === 'impossible' || st === 'danger' ? 'danger' : st === 'warning' ? 'warning' : 'ok';
  const ptsColor = c.level[ptsLevel].fg;

  return (
    <View className="overflow-hidden rounded-card border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      {/* pasek koloru statusu */}
      <View style={{ height: 5, backgroundColor: c.level[level].fg }} />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${name}, status: ${level === 'ok' ? 'spokojnie' : level === 'warning' ? 'uwaga' : 'zagrożony'}`}
        accessibilityHint="Otwiera szczegóły przedmiotu"
        className="gap-4 px-4 pb-3 pt-4 active:opacity-80"
      >
        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="title" numberOfLines={1} className="flex-1">
            {name}
          </AppText>
          <StatusPill level={level} />
        </View>

        <View className="gap-1.5">
          <View className="flex-row justify-between">
            <AppText variant="caption" tone="muted">
              Nieobecności
            </AppText>
            <AppText variant="caption">
              {a.count} / {a.limit} · <AppText variant="caption" style={{ color: absColor }}>{absenceCaption(summary)}</AppText>
            </AppText>
          </View>
          <ProgressBar
            value={a.limit > 0 ? a.count / a.limit : a.count > 0 ? 1 : 0}
            color={absColor}
            accessibilityLabel={`Nieobecności ${a.count} z ${a.limit}`}
          />
        </View>

        {summary.mode === 'grades' && g.status !== 'none' && (
          <View className="gap-1.5">
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted">
                Średnia
              </AppText>
              <AppText variant="caption">
                {g.average !== null ? formatNumber(g.average) : '–'} ·{' '}
                <AppText variant="caption" style={{ color: ptsColor }}>
                  {gradesCaption(summary)}
                </AppText>
              </AppText>
            </View>
            <ProgressBar
              value={g.average !== null ? gradeFraction(g.average) : 0}
              marker={gradeFraction(g.target)}
              color={ptsColor}
              accessibilityLabel={`Średnia ${g.average !== null ? formatNumber(g.average) : 'brak ocen'}, potrzeba ${formatNumber(g.target)}`}
            />
          </View>
        )}

        {summary.mode === 'points' && p.status !== 'none' && (
          <View className="gap-1.5">
            <View className="flex-row justify-between">
              <AppText variant="caption" tone="muted">
                Punkty
              </AppText>
              <AppText variant="caption">
                {formatNumber(p.earned)} / {formatNumber(p.total)} ·{' '}
                <AppText variant="caption" style={{ color: ptsColor }}>
                  {pointsCaption(summary)}
                </AppText>
              </AppText>
            </View>
            <ProgressBar
              value={p.total > 0 ? p.earned / p.total : 0}
              marker={p.total > 0 ? p.threshold / p.total : undefined}
              color={ptsColor}
              accessibilityLabel={`Punkty ${formatNumber(p.earned)} z ${formatNumber(p.total)}, próg ${formatNumber(p.threshold)}`}
            />
          </View>
        )}

      </Pressable>
      <View className="gap-3 px-4 pb-4">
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
