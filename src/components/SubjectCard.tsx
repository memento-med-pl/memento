import { Pressable, View } from 'react-native';

import { formatNumber, type SubjectSummary } from '@/lib/calc';
import { useColors } from '@/theme/colors';

import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { ProgressBar } from './ui/ProgressBar';
import { StatusPill } from './ui/StatusPill';

/** Krótki opis stanu punktów pod paskiem. */
function pointsCaption(s: SubjectSummary): string {
  const p = s.points;
  switch (p.status) {
    case 'none':
      return 'brak zaliczeń punktowych';
    case 'passed':
      return 'zaliczone!';
    case 'impossible':
      return 'nie da się z samych punktów';
    default:
      return `brakuje ${formatNumber(p.missing)} pkt`;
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
}: {
  name: string;
  summary: SubjectSummary;
  onPress: () => void;
  onAddAbsence: () => void;
}) {
  const c = useColors();
  const { points: p, absences: a, level } = summary;
  const absColor = c.level[a.level].fg;
  const ptsLevel = p.status === 'impossible' || p.status === 'danger' ? 'danger' : p.status === 'warning' ? 'warning' : 'ok';
  const ptsColor = p.status === 'passed' ? c.level.ok.fg : c.level[ptsLevel].fg;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, status: ${level === 'ok' ? 'spokojnie' : level === 'warning' ? 'uwaga' : 'zagrożony'}`}
      accessibilityHint="Otwiera szczegóły przedmiotu"
      className="overflow-hidden rounded-card border border-line bg-surface active:opacity-90 dark:border-line-dark dark:bg-surface-dark"
    >
      {/* pasek koloru statusu */}
      <View style={{ height: 5, backgroundColor: c.level[level].fg }} />
      <View className="gap-4 p-4">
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

        {p.status !== 'none' && (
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

        <View className="flex-row">
          <Button
            label="nieobecność"
            icon="add"
            variant="secondary"
            size="compact"
            onPress={onAddAbsence}
            accessibilityLabel="Dodaj nieobecność"
            accessibilityHint={`Dodaje dzisiejszą nieobecność z przedmiotu ${name}`}
          />
        </View>
      </View>
    </Pressable>
  );
}
