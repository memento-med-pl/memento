import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { DateTile, NeedLine } from '@/components/calendar/EventRow';
import { KostekSays } from '@/components/kostek/KostekSays';
import { ScoreRow } from '@/components/ScoreRow';
import { AppText } from '@/components/ui/AppText';
import { confirmAsync } from '@/components/ui/confirm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { deleteEvent, getEvent } from '@/db/calendar';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { formatDateWithWeekday } from '@/lib/dates';
import { EVENT_TYPES, countdown } from '@/lib/events';
import { retakePending } from '@/lib/calc';
import { testLine } from '@/lib/today';
import { useVoice } from '@/hooks/useVoice';
import type { KostekMood } from '@/lib/messages';
import { neededFor } from '@/lib/need';
import { pluralPl } from '@/lib/plural';
import { cancelReminder } from '@/services/reminders';
import { useColors } from '@/theme/colors';

export function EventDetailScreen({ id }: { id: number }) {
  const { data: event, loading } = useLiveQuery(() => getEvent(id), [id]);
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const voice = useVoice();

  if (!event) {
    return (
      <Screen header={<ScreenHeader />}>
        {!loading && <AppText tone="muted">Nie znaleziono wpisu.</AppText>}
      </Screen>
    );
  }

  const t = EVENT_TYPES[event.type];
  const subject = subjects?.find((s) => s.id === event.subjectId) ?? null;
  const assessment = subject?.assessments.find((a) => a.id === event.assessmentId) ?? null;
  const cd = countdown(event.date);
  // „Ile potrzebuję z tego sprawdzianu?” – tylko przed terminem (i w dniu)
  const need = subject && assessment && cd.days >= 0 ? neededFor(subject, subject.assessments, assessment) : null;

  // Kostek tylko przy zbliżającym się sprawdzianie albo gdy po nim brakuje wyniku.
  let kostek: { mood: KostekMood; text: string } | null = null;
  if (cd.days < 0 && assessment && assessment.score === null) {
    kostek = { mood: 'hello', text: 'Jak poszło? Wpisz wynik poniżej, a ja przeliczę resztę.' };
  } else if (t.isTest && cd.days >= 0 && cd.days <= 7) {
    kostek = testLine({
      event,
      subjectName: subject?.name ?? null,
      days: cd.days,
      hour: new Date().getHours(),
      voice,
      retakeOf: assessment && retakePending(assessment) ? assessment.name : null,
    });
  }

  const headline =
    cd.days === 0
      ? 'To już dziś!'
      : cd.days > 0
        ? `${pluralPl(cd.days, 'Został', 'Zostały', 'Zostało')} ${cd.days} ${cd.unit}`
        : `Minęło: ${cd.label}`;

  async function confirmDelete() {
    if (!(await confirmAsync('Usunąć wpis?', event!.title))) return;
    await cancelReminder(event!.notificationId);
    await deleteEvent(event!.id);
    router.back();
  }

  return (
    <Screen
      header={
        <ScreenHeader
          title={t.label}
          right={
            <Pressable
              onPress={() => router.push({ pathname: '/event/[id]/edit', params: { id: String(event.id) } })}
              accessibilityRole="button"
              className="min-h-[44px] justify-center rounded-full border-2 border-field bg-surface px-4 active:opacity-80 dark:border-field-dark dark:bg-surface-dark"
            >
              <AppText variant="label" tone="accent" weight="bold">
                Edytuj
              </AppText>
            </Pressable>
          }
        />
      }
    >
      <Card className="flex-row items-center gap-4">
        <DateTile date={event.date} size="large" />
        <View className="flex-1 gap-1">
          <AppText variant="section">{event.title}</AppText>
          {/* bliskie terminy – turkus, dalsze i minione – szary */}
          <AppText variant="label" weight="bold" tone={cd.days >= 0 && cd.days <= 7 ? 'accent' : 'muted'}>
            {headline}
          </AppText>
        </View>
      </Card>

      {kostek && <KostekSays mood={kostek.mood} text={kostek.text} size={64} />}

      <Card className="gap-3">
        <InfoRow icon="calendar-outline" text={`${formatDateWithWeekday(event.date)}${event.time ? `, ${event.time}` : ''}`} />
        <InfoRow icon={t.icon} text={t.label} />
        {subject && (
          <Pressable
            onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(subject.id) } })}
            accessibilityRole="button"
            accessibilityLabel={`Przedmiot ${subject.name}. Otwórz`}
          >
            <InfoRow icon="folder-open-outline" text={subject.name} trailing="chevron-forward" />
          </Pressable>
        )}
        {event.remind && <InfoRow icon="notifications-outline" text="Przypomnienie dzień wcześniej o 18:00" />}
        {event.countdown && <InfoRow icon="hourglass-outline" text="Odliczanie na ekranie głównym" />}
      </Card>

      {assessment && (
        <Card className="gap-1 px-4">
          <AppText variant="heading" className="px-1">
            Wynik
          </AppText>
          {need && (
            <View className="px-1 pb-1">
              <NeedLine need={need} large />
            </View>
          )}
          <ScoreRow
            assessment={assessment}
            mode={subject?.gradingMode}
            passPercent={subject?.passPercent}
            subjectName={subject?.name}
          />
        </Card>
      )}

      {event.note ? (
        <Card className="gap-1">
          <AppText variant="caption" tone="muted">
            Notatka
          </AppText>
          <AppText selectable>{event.note}</AppText>
        </Card>
      ) : null}

      {/* Etap 3: tu pojawią się notatki głosowe */}

      <Button label="Usuń wpis" icon="trash-outline" variant="danger" onPress={confirmDelete} />
    </Screen>
  );
}

function InfoRow({
  icon,
  text,
  color,
  trailing,
}: {
  icon: string;
  text: string;
  color?: string;
  trailing?: 'chevron-forward';
}) {
  const c = useColors();
  return (
    <View className="min-h-[32px] flex-row items-center gap-3">
      <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={20} color={color ?? c.muted} />
      <AppText variant="label" className="flex-1">
        {text}
      </AppText>
      {trailing && <Ionicons name={trailing} size={18} color={c.muted} />}
    </View>
  );
}
