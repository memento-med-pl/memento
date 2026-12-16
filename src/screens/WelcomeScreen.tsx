import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { loadSampleData } from '@/db/sample';
import { KOSTEK_TEXT } from '@/lib/messages';
import { updateSettings } from '@/db/settings';
import { enterUp } from '@/theme/motion';

export function WelcomeScreen() {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState<'start' | 'sample' | null>(null);
  const trimmed = name.trim();

  const text = trimmed ? KOSTEK_TEXT.welcomeNamed(trimmed) : KOSTEK_TEXT.welcome();

  async function finish(withSample: boolean) {
    setBusy(withSample ? 'sample' : 'start');
    try {
      await updateSettings({ userName: trimmed });
      if (withSample) await loadSampleData();
      await updateSettings({ onboarded: true });
      router.replace('/today');
      // Bez przykładu od razu prowadzimy do dodania pierwszego przedmiotu.
      if (!withSample) router.push('/subject/new');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Zaczynamy" icon="arrow-forward" onPress={() => finish(false)} disabled={!trimmed} loading={busy === 'start'} />
          <Button
            label="Pokaż przykład"
            variant="secondary"
            icon="sparkles-outline"
            onPress={() => finish(true)}
            loading={busy === 'sample'}
            accessibilityHint="Wczytuje przykładowe przedmioty, żeby zobaczyć, jak działa aplikacja"
          />
        </>
      }
    >
      <Animated.View entering={enterUp(0)} className="items-center pt-6">
        <AppText variant="display" weight="number">
          memento
        </AppText>
      </Animated.View>
      <Animated.View entering={enterUp(1)}>
        <KostekSays mood="hello" text={text} size={150} layout="column" always />
      </Animated.View>
      <Animated.View entering={enterUp(2)}>
        <View className="pt-2">
          <TextField
            label="Twoje imię"
            placeholder="np. Ola"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="done"
            maxLength={30}
            onSubmitEditing={() => trimmed && finish(false)}
          />
        </View>
      </Animated.View>
    </Screen>
  );
}
