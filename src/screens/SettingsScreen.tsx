import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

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

export function SettingsScreen() {
  const settings = useAppSettings();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [backupDone, setBackupDone] = useState(false);
  const backup = useBackup();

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
    <Screen header={<ScreenHeader title="Ustawienia" backIcon="close" />}>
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
      <Card className="gap-3">
        <AppText variant="heading">Kostek</AppText>
        <AppText variant="caption" tone="muted">
          Kostek odzywa się tylko w ważnych momentach. Możesz go ograniczyć do samej ikony albo wyłączyć – liczby i
          terminy zostaną na ekranach.
        </AppText>
        <SegmentedControl
          value={settings?.kostekMode ?? 'full'}
          onChange={(v) => updateSettings({ kostekMode: v })}
          options={[
            { value: 'full', label: 'Z dymkami' },
            { value: 'icon', label: 'Sama ikona' },
            { value: 'off', label: 'Wyłączony' },
          ]}
        />
        <AppText variant="caption" tone="muted">
          Jak Kostek ma się do Ciebie zwracać?
        </AppText>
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
          <AppText variant="heading">Kopia zapasowa</AppText>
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
        <AppText variant="heading">Dane</AppText>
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
            router.back();
          }}
        />
        <Button label="Usuń wszystkie dane" variant="danger" icon="trash-outline" onPress={confirmClear} />
      </Card>
    </Screen>
  );
}
