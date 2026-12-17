import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CountdownStrip } from '@/components/calendar/CountdownStrip';
import { InstallBanner } from '@/components/InstallBanner';
import { KostekSays } from '@/components/kostek/KostekSays';
import { QuickScore } from '@/components/QuickScore';
import { SubjectCard } from '@/components/SubjectCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ProfileButton } from '@/components/ui/ProfileButton';
import { Screen } from '@/components/ui/Screen';
import { Snackbar, useSnackbar } from '@/components/ui/Snackbar';
import { listEvents } from '@/db/calendar';
import { deleteAbsence, listSubjectsWithData } from '@/db/subjects';
import { recordAbsence } from '@/services/scoring';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useToday } from '@/hooks/useToday';
import { summarizeSubject } from '@/lib/calc';
import { todayISO } from '@/lib/dates';
import { countdownEvents } from '@/lib/events';
import { KOSTEK_TEXT } from '@/lib/messages';
import { enterUp } from '@/theme/motion';

export function HomeScreen() {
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
  const today = useToday();
  const countdowns = countdownEvents(events ?? [], today);

  async function quickAbsence(subjectId: number, subjectName: string) {
    const subject = subjects?.find((x) => x.id === subjectId);
    if (!subject) return;
    const id = await recordAbsence(subject, todayISO());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    snack.show(`Dodano dzisiejszą nieobecność: ${subjectName}`, 'Cofnij', () => {
      deleteAbsence(id);
    });
  }

  return (
    <View className="flex-1">
      <Screen
        tabs
        header={
          <View className="flex-row items-center justify-between px-[18px] pt-3">
            <AppText variant="title" accessibilityRole="header">
              Przedmioty
            </AppText>
            <ProfileButton />
          </View>
        }
      >
        <InstallBanner />
        {/* Kostek odzywa się tu tylko przy pustej liście – podsumowania są na kartach. */}
        {subjects && items.length === 0 && <KostekSays mood="hello" text={KOSTEK_TEXT.noSubjects} size={84} essential />}

        <CountdownStrip
          events={countdowns}
          subjectName={subjectName}
          onPress={(e) => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } })}
        />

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
      <Snackbar snack={snack} tabs />
    </View>
  );
}
