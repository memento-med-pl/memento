// Kostek tłumaczy, jak dodać memento do ekranu początkowego (Safari / Chrome).

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { updateSettings } from '@/db/settings';
import { useAppSettings } from '@/hooks/useAppSettings';
import { installPlatform } from '@/services/install';
import { useColors } from '@/theme/colors';

type Step = { icon: keyof typeof Ionicons.glyphMap; text: string };

export function InstallScreen() {
  const c = useColors();
  const settings = useAppSettings();
  const ios = installPlatform() === 'ios';

  const steps: Step[] = ios
    ? [
        { icon: 'share-outline', text: 'Dotknij „Udostępnij” na dole Safari (kwadrat ze strzałką w górę).' },
        { icon: 'add-circle-outline', text: 'Przewiń w dół i wybierz „Do ekranu początkowego”, potem „Dodaj”.' },
        { icon: 'apps-outline', text: 'Zamknij Safari i od teraz otwieraj memento z nowej ikonki z Kostkiem.' },
      ]
    : [
        { icon: 'ellipsis-vertical', text: 'Dotknij menu przeglądarki (trzy kropki w rogu).' },
        { icon: 'add-circle-outline', text: 'Wybierz „Dodaj do ekranu głównego” albo „Zainstaluj aplikację”.' },
        { icon: 'apps-outline', text: 'Od teraz otwieraj memento z nowej ikonki z Kostkiem.' },
      ];

  async function done() {
    await updateSettings({ installHintSeen: true });
    if (router.canGoBack()) router.back();
    else router.replace(settings?.onboarded ? '/today' : '/welcome');
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Rozumiem" icon="checkmark" onPress={done} />
          <Button label="Na razie zostanę w przeglądarce" variant="ghost" onPress={done} />
        </>
      }
    >
      <KostekSays
        mood="happy"
        layout="column"
        size={120}
        text={`Cześć! Zanim zaczniemy: dodaj mnie do ekranu początkowego. Wtedy działam jak zwykła aplikacja, także bez internetu.`}
      />
      <Card className="gap-4">
        {steps.map((s, i) => (
          <View key={i} className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-accent-soft dark:bg-accent-soft-dark">
              <Ionicons name={s.icon} size={22} color={c.accent} />
            </View>
            <AppText variant="label" className="flex-1">
              {i + 1}. {s.text}
            </AppText>
          </View>
        ))}
      </Card>
      <Card className="flex-row gap-3" style={{ backgroundColor: c.level.warning.bg, borderColor: c.level.warning.bg }}>
        <Ionicons name="information-circle" size={24} color={c.level.warning.fg} />
        <AppText variant="caption" className="flex-1">
          {ios
            ? 'Ważne: apka z ikonki i strona w Safari mają osobne dane. Dlatego wpisuj wszystko w apce z ikonki – tam też dane są bezpieczniejsze.'
            : 'Ważne: wpisuj wszystko w apce z ikonki – tam dane są bezpieczniejsze.'}
        </AppText>
      </Card>
    </Screen>
  );
}
