// Importy pojedynczych grubości (a nie całej paczki) – do aplikacji trafia tylko 6 plików czcionek.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { Ionicons } from '@expo/vector-icons';

// Nagłówki: Space Grotesk. Cyfry i napis „memento”: Nunito (zaokrąglona). Reszta: Inter.
// Czcionka z ikonkami (+, −, strzałki…) ładuje się razem z resztą na starcie,
// a nie „w locie” – inaczej na wolnym internecie ikonki potrafią się nie pojawić.
export const FONT_ASSETS = {
  ...Ionicons.font,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Nunito_800ExtraBold,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
};

export const FONT = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // dawniej Nunito 800 – Inter 700 wystarcza
  extrabold: 'Inter_700Bold',
  /** Space Grotesk – nagłówki i liczby */
  display: 'SpaceGrotesk_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
  /** Nunito – cyfry (daty, punkty, liczniki) i nazwa „memento” */
  number: 'Nunito_800ExtraBold',
} as const;

export type FontWeightName = keyof typeof FONT;
