import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { confirmAsync } from '@/components/ui/confirm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { loadSampleData } from '@/db/sample';
import { updateSettings } from '@/db/settings';
import { clearAllData } from '@/db/subjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useBackup } from '@/hooks/useBackup';
import { lastBackupLabel } from '@/lib/backup';
import { cancelAllReminders } from '@/services/reminders';
import { useColors } from '@/theme/colors';

export function SettingsScreen() {
  const settings = useAppSettings();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [backupDone, setBackupDone] = useState(false);
  const backup = useBackup();
  const c = useColors();

  useEffect(() => {
    if (settings) setName(settings.userName);
  }, [settings?.userName]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveName() {
    await updateSettings({ userName: name.trim() });
    setSaved(true);
  }

  async function confirmClear() {
    const ok = await confirmAsync(
      'Usunąć wszystkie dane?',
      'Znikną przedmioty, nieobecności, punkty, kalendarz i Twoje imię. Tego nie da się cofnąć.',
      'Usuń wszystko',
    );
    if (!ok) return;
    await cancelAllReminders();
    await clearAllData();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/welcome');
  }

  return (
    <Screen header={<ScreenHeader large title="Ustawienia" backIcon="close" />}>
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
        <Button
          label={saved ? 'Zapisane' : 'Zapisz imię'}
          icon={saved ? 'checkmark' : undefined}
          variant="secondary"
          onPress={saveName}
          disabled={name.trim() === (settings?.userName ?? '')}
        />
      </Card>
      {/* Kostek: jedyny ciemny blok na ekranie */}
      <View className="gap-3 rounded-card p-[18px]" style={{ backgroundColor: c.kostek.panel }}>
        <AppText variant="section" style={{ color: c.kostek.label }}>
          Kostek
        </AppText>
        <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>
          Kostek odzywa się tylko w ważnych momentach. Możesz go ograniczyć do samej ikony albo wyłączyć – liczby i
          terminy zostaną na ekranach.
        </AppText>
        <SegmentedControl
          onDark
          value={settings?.kostekMode ?? 'full'}
          onChange={(v) => updateSettings({ kostekMode: v })}
          options={[
            { value: 'full', label: 'Z dymkami' },
            { value: 'icon', label: 'Sama ikona' },
            { value: 'off', label: 'Wyłączony' },
          ]}
        />
      </View>
      <Card className="gap-3">
        <AppText variant="heading">Jak Kostek ma się do Ciebie zwracać?</AppText>
        <SegmentedControl
          value={settings?.addressForm ?? 'f'}
          onChange={(v) => updateSettings({ addressForm: v })}
          options={[
            { value: 'f', label: 'Forma żeńska' },
            { value: 'm', label: 'Forma męska' },
          ]}
        />
      </Card>
      {backup.supported && (
        <Card className="gap-3">
          <AppText variant="section">Kopia zapasowa</AppText>
          <AppText variant="caption" tone="muted">
            Ostatnia kopia: {lastBackupLabel(settings?.lastBackupAt ?? null)}. Plik .json zachowaj np. w Plikach albo na
            iCloud – wczytasz go nawet na nowym telefonie.
          </AppText>
          <Button
            label={backupDone ? 'Kopia zapisana' : 'Zapisz kopię'}
            icon={backupDone ? 'checkmark' : 'download-outline'}
            onPress={async () => {
              if (await backup.save()) setBackupDone(true);
            }}
            loading={backup.busy === 'save'}
          />
          <Button
            label="Wczytaj kopię"
            variant="secondary"
            icon="cloud-upload-outline"
            onPress={backup.load}
            loading={backup.busy === 'load'}
          />
        </Card>
      )}
      <Card className="gap-3">
        <AppText variant="section">Dane</AppText>
        <AppText variant="caption" tone="muted">
          {Platform.OS === 'web'
            ? 'Wszystko jest zapisane tylko w tej przeglądarce na tym urządzeniu i działa bez internetu. Na iPhonie dodaj memento do ekranu początkowego (Udostępnij → Do ekranu początkowego) – wtedy Safari nie usunie danych.'
            : 'Wszystko jest zapisane tylko na tym telefonie i działa bez internetu.'}
        </AppText>
        <Button
          label="Dodaj przykładowe przedmioty"
          variant="secondary"
          icon="sparkles-outline"
          onPress={async () => {
            await loadSampleData();
            // otwarte bez historii (np. po odświeżeniu) – wtedy na ekran główny
            if (router.canGoBack()) router.back();
            else router.replace('/today');
          }}
        />
        <Button label="Usuń wszystkie dane" variant="danger" icon="trash-outline" onPress={confirmClear} />
      </Card>
    </Screen>
  );
}
