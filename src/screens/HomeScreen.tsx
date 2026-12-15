import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BackupReminder } from '@/components/BackupReminder';
import { CountdownStrip } from '@/components/calendar/CountdownStrip';
import { InstallBanner } from '@/components/InstallBanner';
import { KostekSays } from '@/components/kostek/KostekSays';
import { QuickScore } from '@/components/QuickScore';
import { SubjectCard } from '@/components/SubjectCard';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Snackbar, useSnackbar } from '@/components/ui/Snackbar';
import { listEvents } from '@/db/calendar';
import { addAbsence, deleteAbsence, listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { summarizeSubject } from '@/lib/calc';
import { todayISO } from '@/lib/dates';
import { countdown, countdownEvents, nextTest, reminderSentence } from '@/lib/events';
import { homeLineWithReminder } from '@/lib/messages';
import { enterUp } from '@/theme/motion';

export function HomeScreen() {
  const settings = useAppSettings();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const { data: events } = useLiveQuery(listEvents);
  const snack = useSnackbar();
  const [scoreFor, setScoreFor] = useState<number | null>(null);

  const items = useMemo(
    () =>
      (subjects ?? []).map((s) => ({
        subject: s,
        name: s.name,
        summary: summarizeSubject(s, s.absences, s.assessments),
      })),
    [subjects],
  );
  const subjectName = (id: number | null) => subjects?.find((s) => s.id === id)?.name ?? null;
  const today = todayISO();
  const test = nextTest(events ?? [], today);
  const line = homeLineWithReminder(
    items,
    settings?.userName,
    test ? { text: reminderSentence(test, subjectName(test.subjectId), today), days: countdown(test.date, today).days } : null,
  );
  const countdowns = countdownEvents(events ?? [], today);

  async function quickAbsence(subjectId: number, subjectName: string) {
    const id = await addAbsence(subjectId, todayISO());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    snack.show(`Dodano dzisiejszą nieobecność: ${subjectName}`, 'Cofnij', () => {
      deleteAbsence(id);
    });
  }

  return (
    <View className="flex-1">
      <Screen
        header={
          <View className="flex-row items-center justify-between px-5 pt-2">
            <AppText variant="title" tone="accent" accessibilityRole="header">
              memento
            </AppText>
            <IconButton icon="settings-outline" label="Ustawienia" tone="muted" onPress={() => router.push('/settings')} />
          </View>
        }
      >
        <InstallBanner />
        <KostekSays mood={line.mood} text={line.text} size={96} />
        {settings && (
          <BackupReminder settings={settings} hasData={items.length > 0 || (events?.length ?? 0) > 0} />
        )}

        <CountdownStrip
          events={countdowns}
          subjectName={subjectName}
          onPress={(e) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } })}
        />
        {items.length > 0 && <AppText variant="heading">Przedmioty</AppText>}

        {items.map((it, i) => (
          <Animated.View key={it.subject.id} entering={enterUp(i)}>
            <SubjectCard
              name={it.name}
              summary={it.summary}
              onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(it.subject.id) } })}
              onAddAbsence={() => quickAbsence(it.subject.id, it.name)}
              onAddScore={() => setScoreFor(scoreFor === it.subject.id ? null : it.subject.id)}
              scoreOpen={scoreFor === it.subject.id}
            >
              {scoreFor === it.subject.id && (
                <QuickScore
                  subject={it.subject}
                  onCancel={() => setScoreFor(null)}
                  onDone={({ message, undo }) => {
                    setScoreFor(null);
                    snack.show(message, 'Cofnij', undo);
                  }}
                />
              )}
            </SubjectCard>
          </Animated.View>
        ))}

        <Button
          label={items.length === 0 ? 'Dodaj pierwszy przedmiot' : 'Dodaj przedmiot'}
          icon="add-circle-outline"
          variant={items.length === 0 ? 'primary' : 'secondary'}
          onPress={() => router.push('/subject/new')}
        />
        {/* miejsce na pasek „Cofnij” */}
        <View style={{ height: snack.state ? 64 : 0 }} />
      </Screen>
      <Snackbar snack={snack} />
    </View>
  );
}
