// Kostek raz w tygodniu przypomina o kopii zapasowej (z datą ostatniej).

import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { snoozeBackupReminder } from '@/db/backup';
import type { AppSettings } from '@/db/model';
import { useBackup } from '@/hooks/useBackup';
import { backupReminderText, shouldRemindBackup, snoozeUntil } from '@/lib/backup';
import { fadeIn } from '@/theme/motion';

import { KostekSays } from './kostek/KostekSays';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

export function BackupReminder({ settings, hasData }: { settings: AppSettings; hasData: boolean }) {
  const backup = useBackup();
  const [justSaved, setJustSaved] = useState(false);

  if (justSaved) {
    return (
      <Animated.View entering={fadeIn}>
        <Card>
          <KostekSays mood="celebrating" size={64} text="Kopia zapisana! Przypomnę Ci znowu za tydzień." />
        </Card>
      </Animated.View>
    );
  }

  if (
    !backup.supported ||
    !shouldRemindBackup({ lastBackupAt: settings.lastBackupAt, snoozedUntil: settings.backupSnoozedUntil, hasData })
  ) {
    return null;
  }

  return (
    <Card className="gap-3">
      <KostekSays mood="concerned" size={64} text={backupReminderText(settings.lastBackupAt)} />
      <View className="flex-row gap-2">
        <Button
          label="Zapisz kopię"
          icon="download-outline"
          size="compact"
          className="flex-1"
          loading={backup.busy === 'save'}
          onPress={async () => {
            if (await backup.save()) setJustSaved(true);
          }}
        />
        <Button
          label="Za tydzień"
          variant="ghost"
          size="compact"
          accessibilityLabel="Przypomnij za tydzień"
          onPress={() => snoozeBackupReminder(snoozeUntil())}
        />
      </View>
    </Card>
  );
}
