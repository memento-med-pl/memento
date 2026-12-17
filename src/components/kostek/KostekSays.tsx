// Kostek + dymek z tekstem – tylko w kluczowych momentach (powitanie, sukces,
// ostrzeżenie, przypomnienie, puste ekrany).
//
// Ustawienie „Kostek”: full – z dymkami; icon / off – bez dymków. Wtedy komunikat
// oznaczony jako `essential` (np. pusty ekran) pokazuje się jako zwykły tekst,
// a reszta znika – ważne liczby i tak są na ekranie.

import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useColors } from '@/theme/colors';
import type { KostekMood } from '@/lib/messages';
import { fadeIn } from '@/theme/motion';

import { Kostek, type KostekFraming } from './Kostek';

export function KostekSays({
  mood,
  text,
  size = 88,
  layout = 'row',
  framing,
  essential = false,
  always = false,
  strong,
}: {
  mood: KostekMood;
  text: string;
  /** Druga linia, pogrubiona (np. najpilniejsza sprawa). */
  strong?: string;
  size?: number;
  /** column = Kostek nad dymkiem (np. ekran powitania) */
  layout?: 'row' | 'column';
  /** Domyślnie: popiersie w wierszu, cała postać w kolumnie. */
  framing?: KostekFraming;
  /** Pokaż tekst nawet bez Kostka (np. pusty ekran). */
  essential?: boolean;
  /** Zawsze z Kostkiem, niezależnie od ustawień (ekran powitania). */
  always?: boolean;
}) {
  const settings = useAppSettings();
  const c = useColors();
  const column = layout === 'column';
  const mode = always ? 'full' : (settings?.kostekMode ?? 'full');
  if (mode !== 'full') {
    return essential ? (
      <AppText tone="muted" className="text-center">
        {strong ? `${text} ${strong}` : text}
      </AppText>
    ) : null;
  }
  // Ciemny panel Kostka – jedyny ciemny blok na ekranie. Sam Kostek bez zmian,
  // stoi w zaokrąglonym kwadracie.
  const tileRadius = Math.max(16, Math.round(size * 0.24));
  return (
    <View
      className={`rounded-card p-4 ${column ? 'items-center gap-4' : 'flex-row items-center gap-[14px]'}`}
      style={{ backgroundColor: c.kostek.panel }}
    >
      <View
        className="items-center justify-center overflow-hidden"
        style={{ backgroundColor: c.kostek.tile, borderRadius: tileRadius, padding: column ? 10 : 6 }}
      >
        <Kostek mood={mood} size={size} framing={framing ?? (column ? 'full' : 'bust')} />
      </View>
      <Animated.View key={text + (strong ?? '')} entering={fadeIn} accessibilityLiveRegion="polite" className={column ? 'w-full gap-1' : 'flex-1 gap-1'}>
        <AppText variant="caption" weight="bold" className={column ? 'text-center' : ''} style={{ color: c.kostek.label }}>
          Kostek
        </AppText>
        <AppText variant="body" weight="semibold" className={column ? 'text-center' : ''} style={{ color: '#FFFFFF' }}>
          {text}
        </AppText>
        {strong ? (
          <AppText variant="body" weight="bold" className={column ? 'text-center' : ''} style={{ color: c.kostek.label }}>
            {strong}
          </AppText>
        ) : null}
      </Animated.View>
    </View>
  );
}
