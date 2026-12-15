import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { Ionicons } from '@expo/vector-icons';

// Czcionka z ikonkami (+, −, strzałki…) ładuje się razem z Nunito na starcie,
// a nie „w locie” – inaczej na wolnym internecie ikonki potrafią się nie pojawić.
export const FONT_ASSETS = {
  ...Ionicons.font,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
};

export const FONT = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

export type FontWeightName = keyof typeof FONT;
