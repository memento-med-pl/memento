import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { loadSampleData } from '@/db/sample';
import { setSetting } from '@/db/settings';
import { clearAllData } from '@/db/subjects';
import { useAppSettings } from '@/hooks/useAppSettings';

export function SettingsScreen() {
  const db = useSQLiteContext();
  const settings = useAppSettings();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) setName(settings.userName);
  }, [settings?.userName]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveName() {
    await setSetting(db, 'userName', name.trim());
    setSaved(true);
  }

  function confirmClear() {
    Alert.alert('Usunąć wszystkie dane?', 'Znikną przedmioty, nieobecności, punkty i Twoje imię. Tego nie da się cofnąć.', [
      { text: 'Anuluj', style: 'cancel' },
      {
        text: 'Usuń wszystko',
        style: 'destructive',
        onPress: async () => {
          await clearAllData(db);
          router.dismissAll();
          router.replace('/welcome');
        },
      },
    ]);
  }

  return (
    <Screen header={<ScreenHeader title="Ustawienia" backIcon="close" />}>
      <KostekSays
        mood="happy"
        text={saved ? `Zapisane! Od teraz mówię do Ciebie: ${name.trim() || 'bez imienia'}.` : 'Tu możesz zmienić imię albo zacząć od nowa.'}
        size={72}
      />
      <Card className="gap-3">
        <TextField
          label="Twoje imię"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setSaved(false);
          }}
          autoCapitalize="words"
          maxLength={30}
        />
        <Button label="Zapisz imię" variant="secondary" onPress={saveName} disabled={name.trim() === (settings?.userName ?? '')} />
      </Card>
      <Card className="gap-3">
        <AppText variant="heading">Dane</AppText>
        <AppText variant="caption" tone="muted">
          Wszystko jest zapisane tylko na tym telefonie i działa bez internetu.
        </AppText>
        <Button
          label="Dodaj przykładowe przedmioty"
          variant="secondary"
          icon="sparkles-outline"
          onPress={async () => {
            await loadSampleData(db);
            router.back();
          }}
        />
        <Button label="Usuń wszystkie dane" variant="danger" icon="trash-outline" onPress={confirmClear} />
      </Card>
    </Screen>
  );
}
