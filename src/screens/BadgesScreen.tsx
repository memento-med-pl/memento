// Odznaki i dodatki dla Kostka.

import { View } from 'react-native';

import { Kostek } from '@/components/kostek/Kostek';
import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { updateSettings } from '@/db/settings';
import { useAppSettings } from '@/hooks/useAppSettings';
import { ACCESSORY_NAME, BADGES, type Accessory } from '@/lib/badges';
import { formatDateLong } from '@/lib/dates';
import { pluralPl } from '@/lib/plural';

export function BadgesScreen() {
  const settings = useAppSettings();
  if (!settings) return null;
  const earned = settings.badges;
  const count = BADGES.filter((b) => earned[b.id]).length;
  const worn = (settings.kostekAccessory as Accessory | null) ?? null;
  const unlocked = BADGES.filter((b) => b.accessory && earned[b.id]).map((b) => b.accessory!) as Accessory[];

  const text =
    count === 0
      ? 'Tu zbierasz odznaki za dobre nawyki i wyniki. Niektóre odblokowują dla mnie dodatki!'
      : count === BADGES.length
        ? 'Wszystkie odznaki zdobyte! Jestem z Ciebie dumny!'
        : `Masz ${count} z ${BADGES.length} ${pluralPl(BADGES.length, 'odznaki', 'odznak', 'odznak')}. ${
            unlocked.length ? 'Wybierz, co mam założyć!' : 'Zdobądź taką z dodatkiem, a coś na siebie włożę.'
          }`;

  return (
    <Screen header={<ScreenHeader title="Odznaki" backIcon="close" />}>
      <KostekSays mood={count > 0 ? 'celebrating' : 'happy'} text={text} size={96} />

      <Card className="gap-3">
        <AppText variant="heading">Co nosi Kostek?</AppText>
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Nic" selected={worn === null} onPress={() => updateSettings({ kostekAccessory: null })} />
          {BADGES.filter((b) => b.accessory).map((b) => {
            const has = !!earned[b.id];
            return (
              <Chip
                key={b.id}
                label={has ? ACCESSORY_NAME[b.accessory!] : `🔒 ${ACCESSORY_NAME[b.accessory!]}`}
                selected={worn === b.accessory}
                onPress={() => has && updateSettings({ kostekAccessory: b.accessory! })}
              />
            );
          })}
        </View>
        {unlocked.length > 0 && (
          <View className="flex-row flex-wrap justify-center gap-1">
            {unlocked.map((a) => (
              <View key={a} className="items-center">
                <Kostek mood="happy" size={56} framing="bust" accessory={a} />
              </View>
            ))}
          </View>
        )}
        <AppText variant="caption" tone="muted">
          Zablokowane dodatki (🔒) odblokujesz odznakami poniżej.
        </AppText>
      </Card>

      {BADGES.map((b) => {
        const at = earned[b.id];
        return (
          <Card key={b.id} className={`flex-row items-center gap-3 ${at ? '' : 'opacity-60'}`}>
            <View
              className={`h-14 w-14 items-center justify-center rounded-2xl ${at ? 'bg-accent-soft dark:bg-accent-soft-dark' : 'bg-line dark:bg-line-dark'}`}
              accessible
              accessibilityLabel={at ? 'zdobyta' : 'jeszcze nie'}
            >
              <AppText style={{ fontSize: 28, lineHeight: 34 }}>{at ? b.emoji : '🔒'}</AppText>
            </View>
            <View className="flex-1 gap-0.5">
              <AppText variant="label" weight="bold">
                {b.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {b.how}
                {b.accessory ? ` Nagroda: ${ACCESSORY_NAME[b.accessory]} dla Kostka.` : ''}
              </AppText>
              {at && (
                <AppText variant="caption" tone="accent" weight="bold">
                  Zdobyta {formatDateLong(at.slice(0, 10))}
                </AppText>
              )}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
