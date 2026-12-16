// Menu pod „+”: termin w kalendarzu, nieobecność albo wynik – z dowolnego ekranu.
// Nieobecność i wynik: najpierw przedmiot, potem otwiera się od razu właściwy formularz.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useColors } from '@/theme/colors';

type Kind = 'absence' | 'score';

function Option({
  icon,
  title,
  hint,
  selected = false,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  hint: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      aria-pressed={selected}
      className={`flex-row items-center gap-4 rounded-card border-2 bg-surface p-[18px] active:opacity-80 dark:bg-surface-dark ${
        selected ? 'border-accent' : 'border-transparent'
      }`}
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft dark:bg-accent-soft-dark">
        <Ionicons name={icon} size={24} color={c.accentText} />
      </View>
      <View className="flex-1 gap-0.5">
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      </View>
      <Ionicons name={selected ? 'chevron-down' : 'chevron-forward'} size={20} color={c.muted} />
    </Pressable>
  );
}

export function AddMenuScreen() {
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const [kind, setKind] = useState<Kind | null>(null);

  function openSubject(id: number) {
    router.replace({
      pathname: '/subject/[id]',
      params: { id: String(id), tab: kind === 'absence' ? 'absences' : 'points', add: '1' },
    });
  }

  const subjectPicker = (k: Kind) =>
    kind === k && (
      <View className="gap-3 px-1 pb-1">
        {subjects && subjects.length === 0 ? (
          <>
            <AppText tone="muted">Najpierw dodaj przedmiot.</AppText>
            <Button label="Dodaj przedmiot" icon="add" variant="secondary" onPress={() => router.replace('/subject/new')} />
          </>
        ) : (
          <>
            <AppText variant="caption" tone="muted">
              Z jakiego przedmiotu?
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {(subjects ?? []).map((s) => (
                <Chip key={s.id} label={s.name} selected={false} onPress={() => openSubject(s.id)} />
              ))}
            </View>
          </>
        )}
      </View>
    );

  return (
    <Screen header={<ScreenHeader large title="Co dodać?" backIcon="close" />}>
      <Option
        icon="calendar-outline"
        title="Termin"
        hint="Kolokwium, wejściówka, zajęcia, egzamin…"
        onPress={() => router.replace('/event/new')}
      />
      <Option
        icon="person-remove-outline"
        title="Nieobecność"
        hint="Dzisiejsza albo z innego dnia"
        selected={kind === 'absence'}
        onPress={() => setKind(kind === 'absence' ? null : 'absence')}
      />
      {subjectPicker('absence')}
      <Option
        icon="create-outline"
        title="Wynik"
        hint="Punkty albo ocena z zaliczenia"
        selected={kind === 'score'}
        onPress={() => setKind(kind === 'score' ? null : 'score')}
      />
      {subjectPicker('score')}
    </Screen>
  );
}
