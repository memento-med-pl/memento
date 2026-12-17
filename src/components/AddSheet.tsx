// Małe menu pod „+” na dolnym pasku: wysuwa się od dołu, a po wyborze
// aplikacja przechodzi do właściwego, pełnego ekranu.
// Nieobecność i wynik: najpierw przedmiot (tu, w menu), potem od razu formularz.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useColors } from '@/theme/colors';

type Kind = 'absence' | 'score';

const backdropIn = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
const sheetIn = SlideInDown.duration(260).reduceMotion(ReduceMotion.System);

function Option({
  icon,
  title,
  hint,
  expandable = false,
  selected = false,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  hint: string;
  expandable?: boolean;
  selected?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      aria-expanded={expandable ? selected : undefined}
      className={`min-h-[60px] flex-row items-center gap-3 rounded-2xl px-2 py-2 active:bg-canvas dark:active:bg-canvas-dark ${
        selected ? 'bg-canvas dark:bg-canvas-dark' : ''
      }`}
    >
      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft dark:bg-accent-soft-dark">
        <Ionicons name={icon} size={22} color={c.accentText} />
      </View>
      <View className="flex-1">
        <AppText variant="label" weight="bold">
          {title}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {hint}
        </AppText>
      </View>
      <Ionicons name={expandable && selected ? 'chevron-up' : expandable ? 'chevron-down' : 'chevron-forward'} size={18} color={c.muted} />
    </Pressable>
  );
}

export function AddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { data: subjects } = useLiveQuery(listSubjectsWithData);
  const [kind, setKind] = useState<Kind | null>(null);

  // za każdym otwarciem – od początku
  useEffect(() => {
    if (visible) setKind(null);
  }, [visible]);

  function go(navigate: () => void) {
    onClose();
    navigate();
  }

  const openSubject = (id: number) =>
    go(() =>
      router.push({
        pathname: '/subject/[id]',
        params: { id: String(id), tab: kind === 'absence' ? 'absences' : 'points', add: '1' },
      }),
    );

  const subjectPicker = (k: Kind) =>
    kind === k && (
      <View className="gap-2 px-2 pb-2">
        {subjects && subjects.length === 0 ? (
          <>
            <AppText variant="caption" tone="muted">
              Najpierw dodaj przedmiot.
            </AppText>
            <Button label="Dodaj przedmiot" icon="add" variant="secondary" size="compact" onPress={() => go(() => router.push('/subject/new'))} />
          </>
        ) : (
          <>
            <AppText variant="caption" tone="muted">
              Z jakiego przedmiotu?
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {(subjects ?? []).map((s) => (
                <Chip key={s.id} label={s.name} onPress={() => openSubject(s.id)} />
              ))}
            </View>
          </>
        )}
      </View>
    );

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Animated.View entering={backdropIn} className="absolute inset-0" style={{ backgroundColor: 'rgba(15,23,22,0.45)' }}>
          <Pressable className="flex-1" onPress={onClose} accessibilityRole="button" accessibilityLabel="Zamknij menu" />
        </Animated.View>
        <Animated.View
          entering={sheetIn}
          accessibilityViewIsModal
          aria-modal
          role="dialog"
          aria-label="Co dodać?"
          className="rounded-t-[28px] bg-surface px-3 pt-2 dark:bg-surface-dark"
          style={{ paddingBottom: Math.max(insets.bottom, 12) + 8, maxHeight: height * 0.85 }}
        >
          {/* uchwyt */}
          <View className="mb-1 items-center py-1.5">
            <View className="h-1.5 w-10 rounded-full" style={{ backgroundColor: c.field }} />
          </View>
          <View className="flex-row items-center justify-between px-2 pb-1">
            <AppText variant="heading" accessibilityRole="header">
              Co dodać?
            </AppText>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Zamknij"
              className="h-10 w-10 items-center justify-center rounded-full bg-canvas active:opacity-70 dark:bg-canvas-dark"
            >
              <Ionicons name="close" size={20} color={c.ink} />
            </Pressable>
          </View>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            <Option
              icon="calendar-outline"
              title="Termin"
              hint="Kolokwium, wejściówka, zajęcia, egzamin…"
              onPress={() => go(() => router.push('/event/new'))}
            />
            <Option
              icon="person-remove-outline"
              title="Nieobecność"
              hint="Dzisiejsza albo z innego dnia"
              expandable
              selected={kind === 'absence'}
              onPress={() => setKind(kind === 'absence' ? null : 'absence')}
            />
            {subjectPicker('absence')}
            <Option
              icon="create-outline"
              title="Wynik"
              hint="Punkty albo ocena z zaliczenia"
              expandable
              selected={kind === 'score'}
              onPress={() => setKind(kind === 'score' ? null : 'score')}
            />
            {subjectPicker('score')}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
