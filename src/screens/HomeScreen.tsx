import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { KostekSays } from '@/components/kostek/KostekSays';
import { SubjectCard } from '@/components/SubjectCard';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Snackbar, useSnackbar } from '@/components/ui/Snackbar';
import { addAbsence, deleteAbsence, listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { summarizeSubject } from '@/lib/calc';
import { todayISO } from '@/lib/dates';
import { homeLine } from '@/lib/messages';
import { enterUp } from '@/theme/motion';

export function HomeScreen() {
  const db = useSQLiteContext();
  const settings = useAppSettings();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const snack = useSnackbar();

  const items = useMemo(
    () =>
      (subjects ?? []).map((s) => ({
        subject: s,
        name: s.name,
        summary: summarizeSubject(s, s.absences, s.assessments),
      })),
    [subjects],
  );
  const line = homeLine(items, settings?.userName);

  async function quickAbsence(subjectId: number, subjectName: string) {
    const id = await addAbsence(db, subjectId, todayISO());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    snack.show(`Dodano dzisiejszą nieobecność: ${subjectName}`, 'Cofnij', () => {
      deleteAbsence(db, id);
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
        <KostekSays mood={line.mood} text={line.text} size={96} />

        {items.map((it, i) => (
          <Animated.View key={it.subject.id} entering={enterUp(i)}>
            <SubjectCard
              name={it.name}
              summary={it.summary}
              onPress={() => router.push({ pathname: '/subject/[id]', params: { id: String(it.subject.id) } })}
              onAddAbsence={() => quickAbsence(it.subject.id, it.name)}
            />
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
