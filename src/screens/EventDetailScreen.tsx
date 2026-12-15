import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, View } from 'react-native';

import { CountdownBadge } from '@/components/calendar/EventRow';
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
import { EVENT_TYPES, countdown, reminderSentence } from '@/lib/events';
import type { KostekMood } from '@/lib/messages';
import { cancelReminder } from '@/services/reminders';
import { useColors } from '@/theme/colors';

export function EventDetailScreen({ id }: { id: number }) {
  const db = useSQLiteContext();
  const { data: event, loading } = useLiveQuery((d) => getEvent(d, id), [id]);
  const { data: subjects } = useLiveQuery(listSubjectsWithData);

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

  let mood: KostekMood = 'happy';
  let text = reminderSentence(event, subject?.name ?? null);
  if (cd.days < 0) {
    if (assessment && assessment.score === null) {
      text = `${text} Jak poszło? Wpisz wynik poniżej, a przeliczę punkty.`;
    } else if (assessment?.score != null) {
      mood = 'celebrating';
      text = `${text} Wynik wpisany – brawo!`;
    }
  } else if (t.isTest && cd.days <= 1) {
    mood = 'concerned';
    text = `${text} Krótka powtórka i spać o rozsądnej porze!`;
  } else if (t.isTest) {
    text = `${text} Masz czas, żeby spokojnie się przygotować.`;
  }

  const headline =
    cd.days === 0 ? 'To już dziś!' : cd.days > 0 ? `Zostało ${cd.days} ${cd.unit}` : `Minęło: ${cd.label}`;

  async function confirmDelete() {
    if (!(await confirmAsync('Usunąć wpis?', event!.title))) return;
    await cancelReminder(event!.notificationId);
    await deleteEvent(db, event!.id);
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
              className="mr-2 min-h-[44px] justify-center rounded-xl px-3 active:bg-line dark:active:bg-line-dark"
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
        <CountdownBadge date={event.date} color={t.color} size="large" />
        <View className="flex-1 gap-1">
          <AppText variant="title">{event.title}</AppText>
          <AppText variant="label" style={{ color: t.color }}>
            {headline}
          </AppText>
        </View>
      </Card>

      <KostekSays mood={mood} text={text} size={76} />

      <Card className="gap-3">
        <InfoRow icon="calendar-outline" text={`${formatDateWithWeekday(event.date)}${event.time ? `, ${event.time}` : ''}`} />
        <InfoRow icon={t.icon} text={t.label} color={t.color} />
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
        <Card className="gap-1 px-3">
          <AppText variant="heading" className="px-1">
            Wynik
          </AppText>
          <ScoreRow assessment={assessment} />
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
