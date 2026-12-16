// Publiczny komponent awatara. Reszta aplikacji używa TYLKO tego pliku:
//   <Kostek mood="hello" />
// Renderer (SVG teraz, Rive w przyszłości) jest wymienny – patrz KostekSvg.tsx.
//
// Kostek „żyje”: oddycha, mruga, macha (powitanie), podskakuje (sukces),
// czasem drgnie (uwaga), śpi spokojnie (sen), a dotknięty – podskakuje i macha. Przy włączonym
// „Ogranicz ruch” stoi spokojnie (zmienia się tylko mina).

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Accessory } from '@/lib/badges';
import type { KostekMood } from '@/lib/messages';

import { KostekSvg, type KostekFraming } from './KostekSvg';

export type { KostekFraming, KostekMood };

export type KostekProps = {
  mood: KostekMood;
  /** Szerokość w punktach. */
  size?: number;
  /** full = cała postać, bust = głowa i tułów. */
  framing?: KostekFraming;
  /** Dodatek (muszka, okulary…); domyślnie bez dodatku. */
  accessory?: Accessory | null;
};

const MOOD_LABEL: Record<KostekMood, string> = {
  hello: 'macha na powitanie',
  success: 'cieszy się',
  warning: 'zaniepokojony',
  study: 'uczy się',
  sleep: 'śpi',
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Mruganie i machanie – rysowane klatka po klatce tylko wtedy, gdy coś się rusza. */
function useLife(mood: KostekMood, reduced: boolean) {
  const [blink, setBlink] = useState(false);
  const [wiggle, setWiggle] = useState(0);
  const frame = useRef<number | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  /** Machanie przez `ms` milisekund (ok. 2 machnięcia na sekundę). */
  const wave = useCallback((ms: number) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    const start = Date.now();
    let last = -Infinity;
    const step = () => {
      if (!alive.current) return;
      const t = Date.now() - start;
      if (t >= ms) {
        setWiggle(0);
        frame.current = null;
        return;
      }
      // łagodne wejście i wyjście
      // ok. 30 klatek na sekundę – płynnie, a lżej dla telefonu
      if (t - last >= 33) {
        last = t;
        const env = Math.min(1, t / 200, (ms - t) / 200);
        setWiggle(Math.sin((t / 1000) * Math.PI * 2 * 2.2) * env);
      }
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  // mruganie co kilka sekund (czasem podwójne)
  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setBlink(true);
        timer = setTimeout(() => {
          setBlink(false);
          if (Math.random() < 0.25) {
            timer = setTimeout(() => {
              setBlink(true);
              timer = setTimeout(() => {
                setBlink(false);
                schedule();
              }, 120);
            }, 160);
          } else schedule();
        }, 130);
      }, rand(2200, 5200));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [reduced]);

  // powitanie – macha co jakiś czas; sukces – wymachuje rękami
  useEffect(() => {
    if (reduced || (mood !== 'hello' && mood !== 'success')) return;
    let timer: ReturnType<typeof setTimeout>;
    const loop = (first: boolean) => {
      timer = setTimeout(
        () => {
          wave(mood === 'success' ? 1600 : 1300);
          loop(false);
        },
        first ? 500 : rand(5000, 9000),
      );
    };
    loop(true);
    return () => clearTimeout(timer);
  }, [mood, reduced, wave]);

  return { blink: reduced ? false : blink, wiggle: reduced ? 0 : wiggle, wave };
}

export function Kostek({ mood, size = 96, framing = 'full', accessory }: KostekProps) {
  const reduced = useReducedMotion();
  // Odznaki są na razie wyłączone – Kostek nosi dodatek tylko, gdy przekazano go wprost.
  const worn = accessory ?? null;
  const { blink, wiggle, wave } = useLife(mood, reduced);

  const scale = useSharedValue(1);
  const lift = useSharedValue(0); // podskakiwanie przy świętowaniu
  const jump = useSharedValue(0); // podskok po dotknięciu
  const breath = useSharedValue(0); // oddech
  const shake = useSharedValue(0); // drżenie (stopnie)

  // Małe „podskoczenie” przy zmianie nastroju.
  useEffect(() => {
    if (reduced) return;
    scale.value = withSequence(withTiming(0.92, { duration: 90 }), withSpring(1, { damping: 7 }));
  }, [mood, reduced, scale]);

  // Ruch w tle zależny od nastroju.
  useEffect(() => {
    cancelAnimation(lift);
    cancelAnimation(breath);
    cancelAnimation(shake);
    lift.value = 0;
    shake.value = 0;
    breath.value = 0;
    if (reduced) return;

    const ease = Easing.inOut(Easing.quad);
    // we śnie oddycha wolniej
    breath.value = withRepeat(withTiming(1, { duration: mood === 'sleep' ? 2600 : 1700, easing: ease }), -1, true);

    if (mood === 'success') {
      lift.value = withRepeat(
        withSequence(
          withTiming(-9, { duration: 220, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 650 }),
        ),
        -1,
      );
    } else if (mood === 'warning') {
      shake.value = withRepeat(
        withSequence(
          withDelay(3200, withTiming(1.6, { duration: 60 })),
          withTiming(-1.6, { duration: 70 }),
          withTiming(1, { duration: 70 }),
          withTiming(-1, { duration: 70 }),
          withTiming(0, { duration: 60 }),
        ),
        -1,
      );
    }
  }, [mood, reduced, lift, breath, shake]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: lift.value + jump.value - breath.value * 1.6 },
      { rotate: `${shake.value}deg` },
      { scale: scale.value * (1 + breath.value * 0.012) },
    ],
  }));

  // Dotknięcie: podskok + machnięcie + mrugnięcie.
  const poke = () => {
    if (reduced) return;
    jump.value = withSequence(
      withTiming(-12, { duration: 160, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 6, stiffness: 180 }),
    );
    wave(1100);
  };

  return (
    <Pressable
      onPress={poke}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Kostek, ${MOOD_LABEL[mood]}`}
      // dotknięcie Kostka to tylko zabawa – bez podświetlenia
      style={{ cursor: 'pointer' } as never}
    >
      <Animated.View style={style}>
        <KostekSvg mood={mood} size={size} framing={framing} blink={blink} wiggle={wiggle} accessory={worn} />
      </Animated.View>
    </Pressable>
  );
}
