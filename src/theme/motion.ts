import { FadeIn, FadeInDown, FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

// Delikatne animacje. ReduceMotion.System = wyłączone, gdy telefon ma włączone
// „Ogranicz ruch”, więc nie trzeba tego sprawdzać w każdym komponencie.

export const enterUp = (index = 0) =>
  FadeInDown.duration(320)
    .delay(Math.min(index, 8) * 45)
    .reduceMotion(ReduceMotion.System);

export const fadeIn = FadeIn.duration(220).reduceMotion(ReduceMotion.System);
export const fadeOut = FadeOut.duration(180).reduceMotion(ReduceMotion.System);

export { useReducedMotion };
