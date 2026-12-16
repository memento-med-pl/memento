// Kostek – ilustracja SVG (oryginalny projekt): słodki szkielecik-student medycyny
// w rozpiętym białym fartuchu z podwiniętymi rękawami i z turkusowym stetoskopem.
// Duża okrągła czaszka z delikatnymi szwami, duże okrągłe oczodoły z błyskiem,
// rumieńce, ciemny kontur. Pod fartuchem: mostek, żebra, kręgosłup i miednica.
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

const BONE = '#F4E8D6';
const BONE_SHADE = '#E4D3BA';
const BONE_LINE = '#CDB894';
const OUTLINE = '#2C2729';
const SOCKET = '#1F1A1D';
const BLUSH = '#F59A9A';
const TONGUE = '#F27D86';
const COAT = '#FFFFFF';
const COAT_SHADE = '#E2E8EB';
const LINING = '#2F4A4C';
const TUBE = '#17A398';
const TUBE_DARK = '#0E7A72';
const METAL = '#CDD3DA';
const ACCENT = '#FF7A6B';

const LINE = 2.2;

type Pt = [number, number];

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Kierunek: kąt od pionu w dół, dodatni = na zewnątrz ciała. */
const dirOf = (side: -1 | 1, deg: number): Pt => [side * Math.sin(rad(deg)), Math.cos(rad(deg))];
const move = (p: Pt, d: Pt, len: number): Pt => [p[0] + d[0] * len, p[1] + d[1] * len];
const line = (a: Pt, b: Pt) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;

/** Kreska z konturem (kość, rurka, rękaw). */
function Stroke({ d, color, width, outline = LINE }: { d: string; color: string; width: number; outline?: number }) {
  return (
    <G>
      <Path d={d} stroke={OUTLINE} strokeWidth={width + outline * 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}

/** Kość z kulistymi nasadami na obu końcach. */
function Bone({ a, b, w = 3, knob = 1.35 }: { a: Pt; b: Pt; w?: number; knob?: number }) {
  return (
    <G>
      <Stroke d={line(a, b)} color={BONE} width={w} outline={1.4} />
      <Circle cx={a[0]} cy={a[1]} r={w * 0.5 * knob} fill={BONE} stroke={OUTLINE} strokeWidth={1.4} />
      <Circle cx={b[0]} cy={b[1]} r={w * 0.5 * knob} fill={BONE} stroke={OUTLINE} strokeWidth={1.4} />
    </G>
  );
}

type HandPose = 'open' | 'fist' | 'point';

/** Kreskówkowa kościana dłoń: śródręcze + 4 palce i kciuk (albo pięść / wskazujący palec). */
function Hand({ wrist, dir, thumb, pose = 'open' }: { wrist: Pt; dir: Pt; thumb: 1 | -1; pose?: HandPose }) {
  const palm = move(wrist, dir, 3.2);
  const side: Pt = [-dir[1] * thumb, dir[0] * thumb];
  const fingers: { d: string; w: number }[] = [];
  if (pose === 'open') {
    [1.5, 0.5, -0.5, -1.5].forEach((k, i) => {
      // palce rozchodzą się wachlarzem na boki
      const n = Math.hypot(dir[0] + side[0] * k * 0.24, dir[1] + side[1] * k * 0.24);
      const fd: Pt = [(dir[0] + side[0] * k * 0.24) / n, (dir[1] + side[1] * k * 0.24) / n];
      const base = move(move(palm, side, k * 2), dir, 1.4);
      fingers.push({ d: line(base, move(base, fd, [6.2, 6.9, 6.4, 5.1][i])), w: 2 });
    });
  } else if (pose === 'point') {
    const base = move(palm, side, 1.3);
    fingers.push({ d: line(base, move(base, dir, 6.2)), w: 2 });
  }
  if (pose !== 'fist') {
    const tb = move(palm, side, 2.6);
    const td: Pt = [dir[0] * 0.45 + side[0] * 0.9, dir[1] * 0.45 + side[1] * 0.9];
    fingers.push({ d: line(tb, move(tb, td, 4)), w: 2 });
  }
  const palmR = pose === 'open' ? 3.3 : 4.2;
  return (
    <G>
      {/* każdy palec osobno z konturem, żeby było widać przerwy; na końcu śródręcze */}
      {fingers.map((f, i) => (
        <G key={i}>
          <Path d={f.d} stroke={OUTLINE} strokeWidth={f.w + 2.4} strokeLinecap="round" />
          <Path d={f.d} stroke={BONE} strokeWidth={f.w} strokeLinecap="round" />
        </G>
      ))}
      <Circle cx={palm[0]} cy={palm[1]} r={palmR} fill={BONE} stroke={OUTLINE} strokeWidth={1.4} />
      {pose !== 'open' &&
        [-1, 0, 1].map((k) => {
          // kłykcie zaciśniętej dłoni
          const c = move(move(palm, dir, 2.2), side, k * 1.9 - (pose === 'point' ? 0.6 : 0));
          return <Circle key={k} cx={c[0]} cy={c[1]} r={1.35} fill={BONE} stroke={BONE_LINE} strokeWidth={0.8} />;
        })}
    </G>
  );
}

type ArmPose = { upper: number; fore: number; thumb: 1 | -1; hand?: HandPose };

/** Ręka: rękaw (podwinięty za łokciem), kość przedramienia i dłoń. */
function Arm({ shoulder, side, pose, hand = true }: { shoulder: Pt; side: -1 | 1; pose: ArmPose; hand?: boolean }) {
  const elbow = move(shoulder, dirOf(side, pose.upper), 13);
  const fd = dirOf(side, pose.fore);
  const cuff = move(elbow, fd, 2.6);
  const wrist = move(cuff, fd, 8);
  return (
    <G>
      {hand && (
        <G>
          <Bone a={cuff} b={wrist} w={2.6} knob={1.2} />
          <Hand wrist={wrist} dir={fd} thumb={pose.thumb} pose={pose.hand} />
        </G>
      )}
      <Stroke d={`M${shoulder[0]} ${shoulder[1]} L${elbow[0]} ${elbow[1]} L${cuff[0]} ${cuff[1]}`} color={COAT} width={7.6} />
      {/* podwinięty mankiet */}
      <Stroke d={line(move(cuff, fd, -1.8), cuff)} color={COAT_SHADE} width={9} outline={1.5} />
    </G>
  );
}

function Eye({ cx, cy, mood, blink, wink }: { cx: number; cy: number; mood: KostekMood; blink: boolean; wink: boolean }) {
  if (mood === 'success' || wink) {
    // ^ – oczko zmrużone z radości / puszczone oczko
    return (
      <Path
        d={`M${cx - 7} ${cy + 3} Q${cx} ${cy - 6} ${cx + 7} ${cy + 3}`}
        stroke={SOCKET}
        strokeWidth={3.4}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  if (blink || mood === 'sleep') {
    return (
      <Path
        d={`M${cx - 7} ${cy} Q${cx} ${cy + 5.5} ${cx + 7} ${cy}`}
        stroke={SOCKET}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  // przy nauce wzrok w dół (w laptopa), przy zamyśleniu – w górę
  const dy = mood === 'study' ? 2.4 : mood === 'warning' ? -2 : 0;
  const dx = mood === 'warning' ? 1.4 : 0;
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={8.2} ry={8.8} fill={SOCKET} />
      <Circle cx={cx + 2.6 + dx} cy={cy - 2.8 + dy} r={3.3} fill="#FFFFFF" />
      <Circle cx={cx - 2.8 + dx} cy={cy + 3.2 + dy} r={1.3} fill="#FFFFFF" opacity={0.85} />
    </G>
  );
}

function Mouth({ mood }: { mood: KostekMood }) {
  switch (mood) {
    case 'success':
      return (
        <G>
          <Path d="M50.5 61 Q60 74 69.5 61 Q60 63 50.5 61 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
          <Ellipse cx={60} cy={68} rx={4} ry={2.1} fill={TONGUE} />
        </G>
      );
    case 'hello':
      return (
        <G>
          <Path d="M52.5 61.5 Q60 71 67.5 61.5 Q60 63.5 52.5 61.5 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
          <Ellipse cx={60} cy={66.6} rx={3.2} ry={1.6} fill={TONGUE} />
        </G>
      );
    case 'warning':
      // „hmm…”
      return <Path d="M56 64.6 Q59 62.8 62 64.2 Q63.4 64.8 64.4 64" stroke={SOCKET} strokeWidth={2.2} strokeLinecap="round" fill="none" />;
    case 'study':
      return <Path d="M55 62.8 Q60 66.6 65 62.8" stroke={SOCKET} strokeWidth={2.2} strokeLinecap="round" fill="none" />;
    case 'sleep':
      return <Ellipse cx={60} cy={64} rx={2} ry={2.4} fill={SOCKET} />;
  }
}

/** Nakrycia głowy – rysowane na czaszce, pod oczami. */
function Hat({ accessory }: { accessory?: Accessory | null }) {
  switch (accessory) {
    case 'surgical-cap':
      return (
        <G>
          <Path
            d="M29 33 C29 13 43 3 60 3 C77 3 91 13 91 33 C81 26 71 23 60 23 C49 23 39 26 29 33 Z"
            fill="#5FC8C0"
            stroke={OUTLINE}
            strokeWidth={LINE}
            strokeLinejoin="round"
          />
          {[
            [46, 12],
            [60, 8],
            [74, 12],
            [53, 17],
            [67, 17],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.3} fill="#FFFFFF" opacity={0.85} />
          ))}
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path
            d="M44 16 L42 3 L52 10 L60 2 L68 10 L78 3 L76 16 Q60 12 44 16 Z"
            fill="#FFC542"
            stroke={OUTLINE}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Circle cx={60} cy={10} r={1.9} fill={TONGUE} stroke={OUTLINE} strokeWidth={0.9} />
        </G>
      );
    default:
      return null;
  }
}

function Glasses() {
  return (
    <G>
      {[46.5, 73.5].map((cx) => (
        <Circle key={cx} cx={cx} cy={45} r={11} fill="#FFFFFF" fillOpacity={0.14} stroke={OUTLINE} strokeWidth={2.4} />
      ))}
      <Path d="M57.5 44 Q60 42 62.5 44" stroke={OUTLINE} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Path d="M35.5 43.5 L29 41" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M84.5 43.5 L91 41" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
    </G>
  );
}

function BowTie() {
  return (
    <G>
      <Path d="M60 80 L52 75.5 L52 84.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M60 80 L68 75.5 L68 84.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
      <Circle cx={60} cy={80} r={2.2} fill="#D93D60" stroke={OUTLINE} strokeWidth={1.1} />
    </G>
  );
}

function Head({ mood, blink, accessory }: { mood: KostekMood; blink: boolean; accessory?: Accessory | null }) {
  return (
    <G>
      {/* czaszka: okrągła mózgoczaszka + węższa twarzoczaszka */}
      <Path
        d="M60 5 C79 5 92 18 92 36 C92 48 87.5 55.5 82 59.5 C80.5 67.5 72 74 61 74 C50 74 41.5 69.5 38.5 61.5 C31.5 57.5 28 48 28 36 C28 18 41 5 60 5 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={LINE + 0.2}
        strokeLinejoin="round"
      />
      {/* cień z prawej-dołu */}
      <Path d="M89 44 C87.5 53 83 58 79.5 60.5 C78 67 71.5 72 63 73 C73 69 78 63 79.5 57 C84 54 87.5 50 89 44 Z" fill={BONE_SHADE} />
      {/* delikatne szwy czaszki */}
      <Path d="M31.5 30 C36.5 27 40.5 28.5 44 24.5 C47 21 51 19.5 54 13.5 C55.5 10.5 57 8.5 59 6" stroke={BONE_LINE} strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Path d="M44 24.5 C44 28.5 41 32 37.5 34" stroke={BONE_LINE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <Path d="M71 8.5 C70 12 72.5 14.5 71.5 18.5" stroke={BONE_LINE} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      {/* blask */}
      <Path d="M36 19 Q41 12 48.5 9" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.8} />

      <Hat accessory={accessory} />

      {/* rumieńce */}
      <Ellipse cx={36} cy={55} rx={4.6} ry={3} fill={BLUSH} opacity={0.75} />
      <Ellipse cx={84} cy={55} rx={4.6} ry={3} fill={BLUSH} opacity={0.75} />

      <Eye cx={46.5} cy={45} mood={mood} blink={blink} wink={false} />
      <Eye cx={73.5} cy={45} mood={mood} blink={blink} wink={mood === 'hello' && !blink} />
      {(accessory === 'glasses' || mood === 'study') && <Glasses />}

      {/* uniesiona brew przy zamyśleniu */}
      {mood === 'warning' && (
        <Path d="M66 32 Q73 28.5 80 31.5" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      )}

      {/* otwór nosowy */}
      <Path d="M56.6 53.6 Q60 52 63.4 53.6 Q63 56.8 60 58.6 Q57 56.8 56.6 53.6 Z" fill={SOCKET} stroke={SOCKET} strokeWidth={0.8} strokeLinejoin="round" />

      <Mouth mood={mood} />
    </G>
  );
}

/** Szkielet tułowia: kręgi szyjne, mostek, 5 par żeber, kręgi lędźwiowe i miednica. */
function Skeleton() {
  const ribs = [];
  for (let i = 0; i < 5; i++) {
    const y = 83.2 + i * 3.5;
    const reach = 10.5 - i * 0.7;
    for (const s of [-1, 1]) {
      ribs.push(
        <Stroke
          key={`${i}-${s}`}
          d={`M${60 + s * 1.6} ${y} C${60 + s * 6} ${y - 1.6} ${60 + s * reach} ${y - 0.4} ${60 + s * reach} ${y + 3.6}`}
          color={BONE}
          width={2}
          outline={1.1}
        />,
      );
    }
  }
  const hip = (
    <Path
      d="M58.6 116 C55 112.6 50.4 112.8 49.8 117 C49.4 120.4 51.4 123.6 54.6 125 L58.6 125.6 Z"
      fill={BONE}
      stroke={OUTLINE}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  );
  return (
    <G>
      {/* kręgosłup: szyjny i lędźwiowy */}
      {[73.6, 76.4, 79.2].map((y) => (
        <Rect key={y} x={57.6} y={y} width={4.8} height={2.4} rx={1.1} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
      ))}
      {[101, 104.2, 107.4, 110.6].map((y) => (
        <Rect key={y} x={57.3} y={y} width={5.4} height={2.6} rx={1.2} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
      ))}
      {ribs}
      {/* mostek */}
      <Rect x={58.4} y={81} width={3.2} height={18} rx={1.6} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      {/* miednica */}
      {hip}
      <G transform="translate(120 0) scale(-1 1)">{hip}</G>
      <Path d="M57.2 114.6 L62.8 114.6 L61.6 122.6 L60 125.2 L58.4 122.6 Z" fill={BONE_SHADE} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />
    </G>
  );
}

/** Rozpięty fartuch: podszewka za szkieletem i poły na wierzchu. */
function CoatBack() {
  return (
    <Path
      d="M47 78.5 L52.5 90 C50.5 104 49.5 122 50 139 L70 139 C70.5 122 69.5 104 67.5 90 L73 78.5 Z"
      fill={LINING}
      stroke={OUTLINE}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  );
}

function CoatFront() {
  return (
    <G>
      <Path
        d="M47 78.5 C42 79.5 38.5 82.5 37.5 88 L35.5 135.5 Q35.5 139.5 39.5 139.5 L50 139.5 C49.5 122 50.5 104 52.5 90 Z"
        fill={COAT}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Path
        d="M73 78.5 C78 79.5 81.5 82.5 82.5 88 L84.5 135.5 Q84.5 139.5 80.5 139.5 L70 139.5 C70.5 122 69.5 104 67.5 90 Z"
        fill={COAT}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      {/* fałdy */}
      <Path d="M40.5 100 L39.5 134" stroke={COAT_SHADE} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M79.5 100 L80.5 134" stroke={COAT_SHADE} strokeWidth={2.4} strokeLinecap="round" />
      {/* klapy */}
      <Path d="M47 78.5 L52.5 90 L46 86.5 L43.5 80.5 Z" fill={COAT_SHADE} stroke={OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M73 78.5 L67.5 90 L74 86.5 L76.5 80.5 Z" fill={COAT_SHADE} stroke={OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
      {/* kieszenie */}
      <Path d="M39 117 L47.5 117 L47.2 125 Q47.2 126.5 45.7 126.5 L40.3 126.5 Q38.8 126.5 38.8 125 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M72.5 117 L81 117 L81.2 125 Q81.2 126.5 79.7 126.5 L74.3 126.5 Q72.8 126.5 72.8 125 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
    </G>
  );
}

/** Turkusowy stetoskop na szyi: słuchawki z lewej, głowica z prawej. */
function Stethoscope() {
  return (
    <G>
      <Stroke d="M51 80 C52.5 76.5 67.5 76.5 69 80" color={TUBE} width={2.4} outline={1.2} />
      <Stroke d="M51 80 C47.5 86 47 92 49.5 97" color={TUBE} width={2.4} outline={1.2} />
      <Stroke d="M49.5 97 L46.5 103" color={METAL} width={1.4} outline={1} />
      <Stroke d="M49.5 97 L52.5 103" color={METAL} width={1.4} outline={1} />
      <Circle cx={46.4} cy={104} r={1.7} fill={OUTLINE} />
      <Circle cx={52.6} cy={104} r={1.7} fill={OUTLINE} />
      <Stroke d="M69 80 C73 87 73.5 94 72 99.5" color={TUBE} width={2.4} outline={1.2} />
      <Circle cx={72} cy={104} r={4.4} fill={METAL} stroke={OUTLINE} strokeWidth={1.5} />
      <Circle cx={72} cy={104} r={2.2} fill="#FFFFFF" stroke={TUBE_DARK} strokeWidth={0.8} />
    </G>
  );
}

/** Nogi: kość udowa, kolano, piszczel, stopa z paluszkami. */
function Legs() {
  return (
    <G>
      {[-1, 1].map((s) => {
        const hip: Pt = [60 + s * 5.5, 125.5];
        const knee: Pt = [60 + s * 6.6, 146];
        const ankle: Pt = [60 + s * 6.6, 164];
        const foot: Pt = [ankle[0] + s * 2.6, 168.2];
        return (
          <G key={s}>
            <Bone a={hip} b={knee} w={3.2} />
            <Bone a={knee} b={ankle} w={2.8} />
            <Ellipse cx={foot[0]} cy={foot[1]} rx={6.2} ry={3.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.6} />
            {[0, 1, 2].map((t) => {
              const x = foot[0] + s * (1.2 + t * 1.8);
              return <Path key={t} d={`M${x} ${foot[1] + 0.6} L${x} ${foot[1] + 3}`} stroke={OUTLINE} strokeWidth={1} strokeLinecap="round" />;
            })}
            <Circle cx={ankle[0]} cy={ankle[1]} r={2.2} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
          </G>
        );
      })}
    </G>
  );
}

function armPoses(mood: KostekMood, wiggle: number): [ArmPose, ArmPose] {
  switch (mood) {
    case 'success':
      // obie pięści w górze
      return [
        { upper: 125 + wiggle * 8, fore: 160 + wiggle * 12, thumb: 1, hand: 'fist' },
        { upper: 125 + wiggle * 8, fore: 160 + wiggle * 12, thumb: -1, hand: 'fist' },
      ];
    case 'hello':
      // lewa ręka na biodrze, prawą macha
      return [
        { upper: 28, fore: -40, thumb: -1, hand: 'fist' },
        { upper: 55, fore: 170 + wiggle * 20, thumb: -1, hand: 'open' },
      ];
    case 'warning':
      // palec przy brodzie – „hmm…”
      return [
        { upper: 10, fore: 4, thumb: 1, hand: 'fist' },
        { upper: -60, fore: -168, thumb: 1, hand: 'point' },
      ];
    case 'study':
      // ręce na klawiaturze, schowane za laptopem
      return [
        { upper: 14, fore: -58, thumb: 1 },
        { upper: 14, fore: -58, thumb: 1 },
      ];
    case 'sleep':
      // nieużywane – śpiący Kostek ma ręce złożone na książkach (Books)
      return [
        { upper: 10, fore: 4, thumb: 1 },
        { upper: 10, fore: 4, thumb: 1 },
      ];
  }
}

/** Laptop (pokrywą do nas, z logo-kostką) – nauka. */
function Laptop() {
  return (
    <G>
      <Rect x={44} y={94} width={32} height={20} rx={3} fill={TUBE} stroke={OUTLINE} strokeWidth={LINE} />
      <Path d="M40 114 L80 114 L83 118.5 L37 118.5 Z" fill={METAL} stroke={OUTLINE} strokeWidth={LINE} strokeLinejoin="round" />
      <Path d="M55.5 104 L64.5 104" stroke={COAT} strokeWidth={2.2} strokeLinecap="round" />
      {[
        [55.2, 102.6],
        [55.2, 105.4],
        [64.8, 102.6],
        [64.8, 105.4],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={COAT} />
      ))}
    </G>
  );
}

/** Stos turkusowych książek obok (nauka). */
function SideBooks() {
  return (
    <G>
      <Rect x={6} y={163} width={26} height={8} rx={2} fill={TUBE_DARK} stroke={OUTLINE} strokeWidth={1.8} />
      <Rect x={8.5} y={155} width={22} height={8} rx={2} fill={TUBE} stroke={OUTLINE} strokeWidth={1.8} />
      <Path d="M27 157.8 L27 160.4 M29 165.8 L29 168.4" stroke={COAT} strokeWidth={1.4} strokeLinecap="round" />
    </G>
  );
}

/** Książki, na których śpi Kostek, i złożone na nich ręce w rękawach. */
function Books() {
  return (
    <G>
      <Rect x={30} y={106} width={60} height={11} rx={2.6} fill={TUBE_DARK} stroke={OUTLINE} strokeWidth={LINE} />
      <Rect x={34} y={96} width={52} height={10} rx={2.6} fill={TUBE} stroke={OUTLINE} strokeWidth={LINE} />
      <Path d="M38 101 L82 101" stroke={COAT} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      <Path d="M34 111.5 L86 111.5" stroke={COAT} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      {/* złożone ręce */}
      <Stroke d="M37 91 L56 91" color={COAT} width={7.6} />
      <Stroke d="M83 91 L64 91" color={COAT} width={7.6} />
    </G>
  );
}

function Zzz() {
  return (
    <G>
      <Path d="M92 26 L99 26 L92 33 L99 33" stroke={TUBE} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M101 14 L107 14 L101 20 L107 20" stroke={TUBE} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.8} />
      <Path d="M109 4 L113.5 4 L109 8.5 L113.5 8.5" stroke={TUBE} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />
    </G>
  );
}

function Question() {
  const d = 'M96 13 Q96 6 102 6 Q108 6 108 12 Q108 16 103 17.5 L102.6 21.5';
  return (
    <G>
      <Path d={d} stroke={TUBE} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={102.6} cy={27.5} r={2.1} fill={TUBE} />
    </G>
  );
}

/** Kreski „!” – radość (koralowe) albo powitanie (turkusowe). */
function Ticks({ color, sides }: { color: string; sides: (-1 | 1)[] }) {
  const angles = [-50, -31, -12];
  return (
    <G>
      {sides.flatMap((s) =>
        angles.map((a) => {
          const d: Pt = [s * Math.cos(rad(a)), Math.sin(rad(a))];
          const c: Pt = [60, 36];
          return (
            <Path key={`${s}${a}`} d={line(move(c, d, 37), move(c, d, 43))} stroke={color} strokeWidth={2.6} strokeLinecap="round" />
          );
        }),
      )}
    </G>
  );
}

export function KostekSvg({ mood, size, framing = 'full', blink = false, wiggle = 0, accessory = null }: KostekRendererProps) {
  const [left, right] = armPoses(mood, wiggle);
  // przechylenie głowy: zamyślone, opada we śnie, kołysze się przy machaniu
  const tilt =
    mood === 'warning'
      ? -7
      : mood === 'sleep'
        ? 10
        : mood === 'study'
          ? 3
          : mood === 'hello'
            ? 3 + wiggle * 3
            : wiggle * 4;

  const handsFree = mood !== 'study';
  const arms = (
    <G>
      <Arm shoulder={[41, 85]} side={-1} pose={left} hand={handsFree} />
      <Arm shoulder={[79, 85]} side={1} pose={right} hand={handsFree} />
    </G>
  );

  return (
    <Svg width={size} height={(size * VIEW_HEIGHT[framing]) / 120} viewBox={`0 0 120 ${VIEW_HEIGHT[framing]}`}>
      {/* cień */}
      <Ellipse cx={60} cy={173} rx={24} ry={3} fill="#000000" opacity={0.1} />

      {mood === 'success' && <Ticks color={ACCENT} sides={[-1, 1]} />}
      {mood === 'hello' && <Ticks color={TUBE} sides={[1]} />}
      {mood === 'study' && <SideBooks />}

      <CoatBack />
      <Legs />
      <Skeleton />
      <CoatFront />
      <Stethoscope />
      {accessory === 'bowtie' && <BowTie />}

      {mood === 'sleep' ? (
        <G>
          <Books />
          {/* głowa opada na złożone ręce */}
          <G transform={`translate(0 12) rotate(${tilt} 60 74)`}>
            <Head mood={mood} blink={blink} accessory={accessory} />
          </G>
          <Zzz />
        </G>
      ) : (
        <G>
          {mood === 'study' && arms}
          <G transform={`rotate(${tilt} 60 74)`}>
            <Head mood={mood} blink={blink} accessory={accessory} />
          </G>
          {mood === 'warning' && <Question />}
          {mood !== 'study' && arms}
          {mood === 'study' && <Laptop />}
        </G>
      )}
    </Svg>
  );
}
