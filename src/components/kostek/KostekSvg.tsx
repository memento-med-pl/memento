// Kostek – ilustracja SVG (oryginalny projekt): słodki szkielecik-student medycyny
// ze stetoskopem. Duża głowa, duże błyszczące oczodoły, nosek w kształcie serduszka,
// ale nadal prawdziwe kości: czaszka z żuchwą, obojczyki, mostek, żebra, kręgosłup, miednica.
//
// Ten plik to tylko „renderer” – rysuje jedną klatkę. Ruch (mruganie, machanie)
// steruje Kostek.tsx przez propsy `blink` i `wiggle`. Żeby podmienić na Rive,
// wystarczy napisać KostekRive.tsx z tymi samymi propsami i zmienić import w Kostek.tsx.

import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Accessory } from '@/lib/badges';
import type { KostekMood } from '@/lib/messages';

export type KostekFraming = 'full' | 'bust';

export type KostekRendererProps = {
  mood: KostekMood;
  size: number;
  /** full = cała postać, bust = głowa i tułów (do małych miejsc). */
  framing?: KostekFraming;
  /** Oczy zamknięte (mrugnięcie). */
  blink?: boolean;
  /** Faza machania rękami, -1…1 (0 = spokój). */
  wiggle?: number;
  /** Dodatek odblokowany odznaką. */
  accessory?: Accessory | null;
};

export const VIEW_HEIGHT: Record<KostekFraming, number> = { full: 182, bust: 118 };

const BONE = '#FBF4E8';
const BONE_SHADE = '#EADCC6';
const OUTLINE = '#4A4058';
const SOCKET = '#2F2838';
const BLUSH = '#FF8FA8';
const SWEAT = '#7CC4FF';
const TUBE = '#6D5DFC';
const METAL = '#D5DAE3';

type Pt = [number, number];

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Kierunek kości: kąt od pionu w dół, dodatni = na zewnątrz ciała. */
const dirOf = (side: -1 | 1, deg: number): Pt => [side * Math.sin(rad(deg)), Math.cos(rad(deg))];
const move = (p: Pt, d: Pt, len: number): Pt => [p[0] + d[0] * len, p[1] + d[1] * len];

function Bone({ from, to, width = 3.6 }: { from: Pt; to: Pt; width?: number }) {
  const d = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <G>
      <Path d={d} stroke={OUTLINE} strokeWidth={width + 2.6} strokeLinecap="round" />
      <Path d={d} stroke={BONE} strokeWidth={width} strokeLinecap="round" />
      <Circle cx={from[0]} cy={from[1]} r={width * 0.9} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      <Circle cx={to[0]} cy={to[1]} r={width * 0.9} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
    </G>
  );
}

/** Ręka: ramię + przedramię + okrągła dłoń z trzema paluszkami. */
function Arm({ shoulder, side, upper, fore }: { shoulder: Pt; side: -1 | 1; upper: number; fore: number }) {
  const elbow = move(shoulder, dirOf(side, upper), 17);
  const fd = dirOf(side, fore);
  const wrist = move(elbow, fd, 14);
  const palm = move(wrist, fd, 3.2);
  const px = -fd[1];
  const py = fd[0];
  return (
    <G>
      <Bone from={shoulder} to={elbow} width={3.6} />
      <Bone from={elbow} to={wrist} width={3} />
      {[-1, 0, 1].map((k) => {
        const tip = move([palm[0] + px * k * 2.6, palm[1] + py * k * 2.6], fd, 3.4 - Math.abs(k) * 0.6);
        return <Circle key={k} cx={tip[0]} cy={tip[1]} r={1.9} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />;
      })}
      <Circle cx={palm[0]} cy={palm[1]} r={4} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
    </G>
  );
}

function Eye({ cx, cy, mood, blink }: { cx: number; cy: number; mood: KostekMood; blink: boolean }) {
  if (mood === 'success') {
    // ^ ^ – oczy zmrużone ze szczęścia
    return (
      <Path
        d={`M${cx - 7} ${cy + 3} Q${cx} ${cy - 7} ${cx + 7} ${cy + 3}`}
        stroke={SOCKET}
        strokeWidth={3.2}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  if (blink || mood === 'sleep') {
    return (
      <Path
        d={`M${cx - 7} ${cy + 1} Q${cx} ${cy + 6} ${cx + 7} ${cy + 1}`}
        stroke={SOCKET}
        strokeWidth={2.8}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  // przy nauce wzrok w książce, przy niepokoju – lekko w dół
  const down = mood === 'study' ? 2.6 : mood === 'warning' ? 1.2 : 0;
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={8.6} ry={9.8} fill={SOCKET} />
      <Circle cx={cx + 2.8} cy={cy - 3.4 + down} r={3.4} fill="#FFFFFF" />
      <Circle cx={cx - 3} cy={cy + 3.8 + down} r={1.5} fill="#FFFFFF" opacity={0.9} />
      {mood === 'warning' && <Circle cx={cx + 3.6} cy={cy + 4.4} r={1} fill="#FFFFFF" opacity={0.7} />}
    </G>
  );
}

function Mouth({ mood }: { mood: KostekMood }) {
  const teeth = (y: number, xs: number[]) =>
    xs.map((x) => <Path key={x} d={`M${x} ${y} l0 2`} stroke={OUTLINE} strokeWidth={0.7} />);
  switch (mood) {
    case 'success':
      return (
        <G>
          <Path d="M48 59 Q60 75 72 59 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />
          <Path d="M49.6 59.8 L70.4 59.8 L69.4 62.2 L50.6 62.2 Z" fill="#FFFFFF" />
          {teeth(60, [54.5, 60, 65.5])}
          <Ellipse cx={60} cy={67.6} rx={4.4} ry={2.2} fill="#FF7A93" />
        </G>
      );
    case 'hello':
      return (
        <G>
          <Path d="M50.5 60 Q60 70 69.5 60 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />
          <Path d="M52 60.7 L68 60.7 L67.2 62.7 L52.8 62.7 Z" fill="#FFFFFF" />
          {teeth(60.8, [56, 60, 64])}
        </G>
      );
    case 'warning':
      return <Path d="M53 66 Q60 58.5 67 66 Q60 63.6 53 66 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />;
    case 'study':
      // skupienie – lekko zaciśnięte usta
      return <Path d="M54.5 63.5 Q60 65.5 65.5 63.5" stroke={SOCKET} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
    case 'sleep':
      return <Ellipse cx={60} cy={64} rx={2.4} ry={2.8} fill={SOCKET} />;
  }
}

/** Nakrycia głowy – rysowane na czaszce, pod oczami i brwiami. */
function Hat({ accessory }: { accessory?: Accessory | null }) {
  switch (accessory) {
    case 'surgical-cap':
      return (
        <G>
          <Path
            d="M29 30 C29 11 44 1 60 1 C76 1 91 11 91 30 C80 23 70 20 60 20 C50 20 40 23 29 30 Z"
            fill="#5FC8C0"
            stroke={OUTLINE}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {[
            [46, 10],
            [60, 7],
            [74, 10],
            [53, 15],
            [67, 15],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.3} fill="#FFFFFF" opacity={0.8} />
          ))}
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path
            d="M43 16 L41 3 L51 10 L60 0.5 L69 10 L79 3 L77 16 Q60 12 43 16 Z"
            fill="#FFC542"
            stroke={OUTLINE}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <Circle cx={60} cy={9.5} r={2} fill="#FF7A93" stroke={OUTLINE} strokeWidth={0.8} />
          <Circle cx={49} cy={12} r={1.4} fill="#6D5DFC" />
          <Circle cx={71} cy={12} r={1.4} fill="#3DD68C" />
        </G>
      );
    default:
      return null;
  }
}

function Glasses() {
  return (
    <G>
      {[47, 73].map((cx) => (
        <Circle key={cx} cx={cx} cy={37} r={11.5} fill="#FFFFFF" fillOpacity={0.18} stroke={OUTLINE} strokeWidth={2.2} />
      ))}
      <Path d="M58.5 35.5 Q60 33.5 61.5 35.5" stroke={OUTLINE} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Path d="M35.5 35 L29.5 32.5" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
      <Path d="M84.5 35 L90.5 32.5" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

function BowTie() {
  return (
    <G>
      <Path d="M60 86 L50 80.5 L50 91.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.3} strokeLinejoin="round" />
      <Path d="M60 86 L70 80.5 L70 91.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.3} strokeLinejoin="round" />
      <Circle cx={60} cy={86} r={2.6} fill="#D93D60" stroke={OUTLINE} strokeWidth={1.1} />
    </G>
  );
}

function Head({ mood, blink, accessory }: { mood: KostekMood; blink: boolean; accessory?: Accessory | null }) {
  return (
    <G>
      {/* żuchwa – cień pod czaszką */}
      <Path
        d="M40 60 C42 68 50 74 60 74 C70 74 78 68 80 60"
        stroke={OUTLINE}
        strokeWidth={1.4}
        fill={BONE_SHADE}
      />
      {/* czaszka */}
      <Path
        d="M60 6 C80 6 92 20 92 38 C92 48 88 55 82 58 C80 66 72 72 60 72 C48 72 40 66 38 58 C32 55 28 48 28 38 C28 20 40 6 60 6 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* szew wieńcowy, blask, kości policzkowe */}
      <Path d="M45 12 C51 15.5 56 14.5 60 16.5 C64 14.5 69 15.5 75 12" stroke={BONE_SHADE} strokeWidth={1.3} fill="none" />
      <Path d="M38 23 Q44 12 55 9.5" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M36 55 Q39.5 57.5 43 56" stroke={BONE_SHADE} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <Path d="M84 55 Q80.5 57.5 77 56" stroke={BONE_SHADE} strokeWidth={1.4} fill="none" strokeLinecap="round" />

      <Hat accessory={accessory} />

      {/* rumieńce */}
      <Ellipse cx={37.5} cy={50} rx={5.2} ry={3} fill={BLUSH} opacity={0.55} />
      <Ellipse cx={82.5} cy={50} rx={5.2} ry={3} fill={BLUSH} opacity={0.55} />

      <Eye cx={47} cy={37} mood={mood} blink={blink} />
      <Eye cx={73} cy={37} mood={mood} blink={blink} />
      {(accessory === 'glasses' || mood === 'study') && <Glasses />}

      {/* brwi (łuki brwiowe) – mimika */}
      {mood === 'warning' && (
        <G>
          <Path d="M40 26.5 L53.5 21.5" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M66.5 21.5 L80 26.5" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
        </G>
      )}

      {/* nosek – otwór gruszkowaty w kształcie serduszka */}
      <Path d="M60 50 C58.6 47.6 55.4 48.2 56 51 C56.4 52.6 58.4 54 60 55.4 C61.6 54 63.6 52.6 64 51 C64.6 48.2 61.4 47.6 60 50 Z" fill={SOCKET} />

      <Mouth mood={mood} />

      {mood === 'warning' && (
        <Path d="M91 18 Q86.5 26 91 29.5 Q95.5 26 91 18 Z" fill={SWEAT} stroke={OUTLINE} strokeWidth={1.2} />
      )}
    </G>
  );
}

function Ribs() {
  const ribs = [];
  for (let i = 0; i < 4; i++) {
    const y = 92 + i * 5;
    const out = 15 - i * 1.6;
    const drop = 5 + i * 0.4;
    const left = `M58 ${y} C${60 - out - 3} ${y - 2.5} ${60 - out - 2} ${y + drop - 1.5} ${60 - out + 3} ${y + drop}`;
    const right = `M62 ${y} C${60 + out + 3} ${y - 2.5} ${60 + out + 2} ${y + drop - 1.5} ${60 + out - 3} ${y + drop}`;
    for (const [k, d] of [left, right].entries()) {
      ribs.push(
        <G key={`${i}-${k}`}>
          <Path d={d} stroke={OUTLINE} strokeWidth={4.2} fill="none" strokeLinecap="round" />
          <Path d={d} stroke={BONE} strokeWidth={2} fill="none" strokeLinecap="round" />
        </G>,
      );
    }
  }
  return <G>{ribs}</G>;
}

function Vertebra({ y, w = 6, h = 3.6 }: { y: number; w?: number; h?: number }) {
  return <Rect x={60 - w / 2} y={y} width={w} height={h} rx={1.6} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />;
}

type ArmPose = { upper: number; fore: number };
const REST: ArmPose = { upper: 12, fore: 6 };

function armPoses(mood: KostekMood, wiggle: number): [ArmPose, ArmPose] {
  switch (mood) {
    case 'success': {
      const up: ArmPose = { upper: 135 + wiggle * 8, fore: 168 + wiggle * 18 };
      return [up, up];
    }
    case 'hello':
      // lewa luźno, prawą macha
      return [REST, { upper: 70, fore: 152 + wiggle * 24 }];
    case 'warning':
      // dłoń przy brodzie – „hmm, to trzeba ogarnąć”
      return [REST, { upper: 16, fore: -18 }];
    case 'study':
      // obie ręce pod książką (dłonie rysuje Book na jej brzegach)
      return [
        { upper: 14, fore: -60 },
        { upper: 14, fore: -60 },
      ];
    case 'sleep':
      return [
        { upper: 4, fore: 0 },
        { upper: 4, fore: 0 },
      ];
  }
}

/** Otwarta książka trzymana przed klatką piersiową (nastrój „nauka”) – rysowana na rękach, dłonie na brzegach. */
function Book() {
  return (
    <G>
      <Path
        d="M40 96 L40 117 Q50 115 60 118 Q70 115 80 117 L80 96 Q70 94 60 97 Q50 94 40 96 Z"
        fill={TUBE}
        stroke={OUTLINE}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Path d="M60 98 Q51 95.5 43 97 L43 114.5 Q51 113 60 115.5 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      <Path d="M60 98 Q69 95.5 77 97 L77 114.5 Q69 113 60 115.5 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      {[101.5, 105, 108.5].map((y) => (
        <G key={y}>
          <Path d={`M46.5 ${y} Q51 ${y - 0.8} 56.5 ${y + 0.6}`} stroke={BONE_SHADE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
          <Path d={`M63.5 ${y + 0.6} Q69 ${y - 0.8} 73.5 ${y}`} stroke={BONE_SHADE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
        </G>
      ))}
      {/* dłonie na brzegach książki */}
      {[41.5, 78.5].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={110} r={4} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
          <Circle cx={x + (x < 60 ? 3.2 : -3.2)} cy={107} r={1.9} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
        </G>
      ))}
    </G>
  );
}

/** „Z z” nad głową śpiącego Kostka. */
function Zzz() {
  return (
    <G>
      <Path d="M93 14 L101 14 L93 22 L101 22" stroke={TUBE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M105 4 L110 4 L105 9 L110 9" stroke={TUBE} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />
    </G>
  );
}

export function KostekSvg({ mood, size, framing = 'full', blink = false, wiggle = 0, accessory = null }: KostekRendererProps) {
  const celebrating = mood === 'success';
  const [left, right] = armPoses(mood, wiggle);
  // przechylenie głowy: zamyślone przy niepokoju, opada we śnie, kołysze się przy machaniu
  const tilt =
    mood === 'warning'
      ? -7
      : mood === 'sleep'
        ? 9
        : mood === 'study'
          ? 4
          : mood === 'hello'
            ? 3 + wiggle * 3
            : celebrating
              ? wiggle * 4
              : 0;

  const hips: [Pt, Pt] = [
    [53.5, 134],
    [66.5, 134],
  ];
  const knees: [Pt, Pt] = [
    [52, 152],
    [68, 152],
  ];
  const ankles: [Pt, Pt] = [
    [51, 169],
    [69, 169],
  ];

  return (
    <Svg width={size} height={(size * VIEW_HEIGHT[framing]) / 120} viewBox={`0 0 120 ${VIEW_HEIGHT[framing]}`}>
      {/* cień */}
      <Ellipse cx={60} cy={178} rx={24} ry={3} fill="#000000" opacity={0.08} />

      {celebrating && (
        <G>
          <Rect x={8} y={20} width={5} height={9} rx={1.5} fill="#6D5DFC" transform="rotate(-20 10 24)" />
          <Circle cx={108} cy={18} r={3} fill="#FFC542" />
          <Rect x={104} y={96} width={5} height={9} rx={1.5} fill={BLUSH} transform="rotate(25 106 100)" />
          <Circle cx={12} cy={96} r={2.6} fill="#3DD68C" />
          <Rect x={96} y={4} width={4} height={7} rx={1.5} fill="#3DD68C" transform="rotate(15 98 7)" />
          <Circle cx={22} cy={6} r={2.2} fill="#FF7A59" />
          <Circle cx={113} cy={64} r={2} fill="#6D5DFC" />
          <Path d="M8 60 l2 -4 l2 4 l-4 0 Z" fill="#FFC542" />
        </G>
      )}

      {/* nogi */}
      {[0, 1].map((i) => (
        <G key={i}>
          <Bone from={hips[i]} to={knees[i]} width={4} />
          <Bone from={knees[i]} to={ankles[i]} width={3.4} />
          <Ellipse cx={knees[i][0]} cy={knees[i][1]} rx={3.2} ry={2.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
          <Ellipse
            cx={ankles[i][0] + (i === 0 ? -3 : 3)}
            cy={ankles[i][1] + 3.4}
            rx={6.6}
            ry={3.6}
            fill={BONE}
            stroke={OUTLINE}
            strokeWidth={1.4}
          />
        </G>
      ))}

      {/* kręgosłup lędźwiowy + miednica */}
      {[109, 113, 117].map((y) => (
        <Vertebra key={y} y={y} w={7} h={3.6} />
      ))}
      <Path
        d="M60 122 C55 119 47 119 44 123 C42 128 45 133 51 135 L55 136 C57 134 59 132 60 130 C61 132 63 134 65 136 L69 135 C75 133 78 128 76 123 C73 119 65 119 60 122 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Path d="M57 123 L60 130 L63 123 Z" fill={BONE_SHADE} stroke={OUTLINE} strokeWidth={0.9} strokeLinejoin="round" />

      {/* klatka piersiowa */}
      {[88, 92, 96, 100, 104].map((y) => (
        <Vertebra key={y} y={y} w={5} h={3.2} />
      ))}
      <Ribs />
      <Path d="M58 87.5 L62 87.5 L61.6 103 L60 106 L58.4 103 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />

      {/* obojczyki */}
      {['M58 87 C53 84.5 48 86 44 88.5', 'M62 87 C67 84.5 72 86 76 88.5'].map((d) => (
        <G key={d}>
          <Path d={d} stroke={OUTLINE} strokeWidth={4.4} strokeLinecap="round" fill="none" />
          <Path d={d} stroke={BONE} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        </G>
      ))}

      {/* szyja */}
      {[74, 78.5, 83].map((y) => (
        <Vertebra key={y} y={y} w={6} h={3.4} />
      ))}

      {/* stetoskop przewieszony przez szyję: z lewej głowica, z prawej słuchawki */}
      <Path
        d="M49.5 90 C47 82 51 78.5 60 78.5 C69 78.5 73 82 70.5 90"
        stroke={OUTLINE}
        strokeWidth={4.2}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M49.5 90 C47 82 51 78.5 60 78.5 C69 78.5 73 82 70.5 90"
        stroke={TUBE}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
      />
      {/* lewa strona: rurka + głowica */}
      <Path d="M49.5 90 C47.5 98 47.5 104 49 110" stroke={OUTLINE} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      <Path d="M49.5 90 C47.5 98 47.5 104 49 110" stroke={TUBE} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Rect x={47.5} y={109} width={3.4} height={3.4} rx={0.8} fill={METAL} stroke={OUTLINE} strokeWidth={1} />
      <Circle cx={49.2} cy={116.2} r={4.6} fill={METAL} stroke={OUTLINE} strokeWidth={1.3} />
      <Circle cx={49.2} cy={116.2} r={2.4} fill="#FFFFFF" stroke={OUTLINE} strokeWidth={0.8} />
      {/* prawa strona: rurka rozdziela się na dwie metalowe słuchawki */}
      <Path d="M70.5 90 C72.5 96 73 100 72 104" stroke={OUTLINE} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      <Path d="M70.5 90 C72.5 96 73 100 72 104" stroke={TUBE} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {['M72 104 L68.5 112.5', 'M72 104 L76 112'].map((d) => (
        <G key={d}>
          <Path d={d} stroke={OUTLINE} strokeWidth={3} strokeLinecap="round" />
          <Path d={d} stroke={METAL} strokeWidth={1.4} strokeLinecap="round" />
        </G>
      ))}
      <Circle cx={68.2} cy={113.6} r={1.9} fill={OUTLINE} />
      <Circle cx={76.3} cy={113.1} r={1.9} fill={OUTLINE} />

      {/* głowa (przechyla się) */}
      <G transform={`rotate(${tilt} 60 78)`}>
        <Head mood={mood} blink={blink} accessory={accessory} />
      </G>
      {accessory === 'bowtie' && <BowTie />}

      {mood === 'sleep' && <Zzz />}

      {/* ręce na wierzchu – przy świętowaniu sięgają nad głowę */}
      <Arm shoulder={[44, 89]} side={-1} upper={left.upper} fore={left.fore} />
      <Arm shoulder={[76, 89]} side={1} upper={right.upper} fore={right.fore} />
      {mood === 'study' && <Book />}
    </Svg>
  );
}
