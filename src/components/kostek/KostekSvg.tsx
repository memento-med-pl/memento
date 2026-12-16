// Kostek – ilustracja SVG (oryginalny projekt): słodki szkielecik-student medycyny
// w białym fartuchu, z turkusowym stetoskopem. Duża okrągła czaszka ze szwami,
// duże błyszczące oczy, rumieńce, gruby ciemny kontur. Pod rozpiętym fartuchem
// widać żebra, kręgosłup i miednicę.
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

const BONE = '#FBF3E4';
const BONE_SHADE = '#EBDCC2';
const OUTLINE = '#2B2530';
const SOCKET = '#221D27';
const BLUSH = '#FF8FA3';
const TONGUE = '#FF7A90';
const COAT = '#FFFFFF';
const COAT_SHADE = '#DDE5EA';
const INSIDE = '#35454D';
const TUBE = '#17A398';
const TUBE_DARK = '#0E7A72';
const METAL = '#D5DAE3';
const BURST = '#FF5A5F';

const LINE = 2.4;

type Pt = [number, number];

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Kierunek kości: kąt od pionu w dół, dodatni = na zewnątrz ciała. */
const dirOf = (side: -1 | 1, deg: number): Pt => [side * Math.sin(rad(deg)), Math.cos(rad(deg))];
const move = (p: Pt, d: Pt, len: number): Pt => [p[0] + d[0] * len, p[1] + d[1] * len];

/** Kreska z konturem (kość, rurka, rękaw). */
function Stroke({ d, color, width, outline = 2.4 }: { d: string; color: string; width: number; outline?: number }) {
  return (
    <G>
      <Path d={d} stroke={OUTLINE} strokeWidth={width + outline * 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}

const rot = (d: Pt, deg: number): Pt => {
  const c = Math.cos(rad(deg));
  const n = Math.sin(rad(deg));
  return [d[0] * c - d[1] * n, d[0] * n + d[1] * c];
};

/** Paliczek / mała kość: kreska z konturem. */
function Seg({ a, b, w = 1.5 }: { a: Pt; b: Pt; w?: number }) {
  return <Stroke d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} color={BONE} width={w} outline={0.85} />;
}

/** Staw – małe kółko na połączeniu kości. */
function Joint({ at, r = 1 }: { at: Pt; r?: number }) {
  return <Circle cx={at[0]} cy={at[1]} r={r} fill={BONE} stroke={OUTLINE} strokeWidth={0.75} />;
}

/** Łańcuch kości o podanych długościach – zwraca kości i stawy (palec). */
function Chain({ from, dir, lens, w = 1.5, bend = 0 }: { from: Pt; dir: Pt; lens: number[]; w?: number; bend?: number }) {
  const parts = [];
  const joints = [];
  let p = from;
  let d = dir;
  for (let i = 0; i < lens.length; i++) {
    const q = move(p, d, lens[i]);
    parts.push(<Seg key={`s${i}`} a={p} b={q} w={w * (1 - i * 0.12)} />);
    if (i < lens.length - 1) joints.push(<Joint key={`j${i}`} at={q} r={w * 0.62} />);
    p = q;
    d = rot(d, bend);
  }
  return (
    <G>
      {parts}
      {joints}
    </G>
  );
}

type HandPose = 'open' | 'point' | 'grip';

/**
 * Kościana dłoń jak w atlasie: kość promieniowa i łokciowa, nadgarstek (kości nadgarstka),
 * 5 kości śródręcza i paliczki – kciuk ma 2 paliczki, pozostałe palce po 3.
 * `dir` – kierunek palców, `thumb` – po której stronie (±1) jest kciuk.
 */
function Hand({ wrist, dir, thumb, pose = 'open' }: { wrist: Pt; dir: Pt; thumb: 1 | -1; pose?: HandPose }) {
  const k = 1.55; // chibi – dłonie trochę większe niż w atlasie
  const p: Pt = [-dir[1] * thumb, dir[0] * thumb];
  const carpus = move(wrist, dir, 2.2 * k);
  // palec wskazujący, środkowy, serdeczny, mały (od strony kciuka)
  const fingers = [
    { off: 1.95, meta: 3.3, ph: [2.3, 1.5, 1.1], fan: 7 },
    { off: 0.65, meta: 3.5, ph: [2.5, 1.65, 1.15], fan: 2 },
    { off: -0.65, meta: 3.3, ph: [2.3, 1.55, 1.1], fan: -3 },
    { off: -1.95, meta: 2.9, ph: [1.8, 1.2, 0.95], fan: -9 },
  ];
  return (
    <G>
      {/* kość promieniowa i łokciowa */}
      <Seg a={move(move(wrist, dir, -4), p, 1.5)} b={move(wrist, p, 1.5)} w={2} />
      <Seg a={move(move(wrist, dir, -4), p, -1.5)} b={move(wrist, p, -1.5)} w={1.6} />
      {fingers.map((f, i) => {
        const base = move(carpus, p, f.off * 0.75 * k);
        const d = rot(dir, f.fan * thumb);
        const bent = pose === 'grip' || (pose === 'point' && i > 0);
        const lens = (bent ? [f.meta, f.ph[0] * 0.75] : [f.meta, ...f.ph]).map((l) => l * k);
        return <Chain key={i} from={base} dir={d} lens={lens} w={1.9} bend={bent ? 70 * -thumb : 0} />;
      })}
      {/* kciuk: śródręcze + 2 paliczki */}
      <Chain
        from={move(carpus, p, 1.9 * k)}
        dir={rot(dir, -48 * thumb)}
        lens={(pose === 'grip' ? [2.6, 1.8] : [2.6, 2, 1.4]).map((l) => l * k)}
        w={2}
        bend={pose === 'grip' ? 0 : 14 * thumb}
      />
      {/* nadgarstek – 8 drobnych kostek zlanych w jedną bryłkę */}
      <Circle cx={carpus[0]} cy={carpus[1]} r={3.6} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
      <Path
        d={`M${carpus[0] - p[0] * 2.2} ${carpus[1] - p[1] * 2.2} L${carpus[0] + p[0] * 2.2} ${carpus[1] + p[1] * 2.2}`}
        stroke={BONE_SHADE}
        strokeWidth={0.8}
        strokeLinecap="round"
      />
    </G>
  );
}

/** Ręka w rękawie fartucha (pod nim kość ramienna, łokieć, przedramię), mankiet i dłoń. */
function Arm({
  shoulder,
  side,
  pose,
  hand = true,
  handPose = 'open',
}: {
  shoulder: Pt;
  side: -1 | 1;
  pose: ArmPose;
  hand?: boolean;
  handPose?: HandPose;
}) {
  const elbow = move(shoulder, dirOf(side, pose.upper), 15);
  const fd = dirOf(side, pose.fore);
  const cuff = move(elbow, fd, 11);
  const wrist = move(cuff, fd, 5);
  return (
    <G>
      {hand && <Hand wrist={wrist} dir={fd} thumb={pose.thumb} pose={handPose} />}
      <Stroke d={`M${shoulder[0]} ${shoulder[1]} L${elbow[0]} ${elbow[1]} L${cuff[0]} ${cuff[1]}`} color={COAT} width={8.4} />
      <Circle cx={cuff[0]} cy={cuff[1]} r={4.6} fill={COAT_SHADE} stroke={OUTLINE} strokeWidth={1.6} />
    </G>
  );
}

/**
 * Noga: kość udowa z głową w panewce i kłykciami, rzepka, piszczel i strzałka,
 * kostki (wyrostki), stęp, 5 kości śródstopia i palce (paluch ma 2 paliczki).
 * `s` = -1 lewa (po lewej stronie obrazka), 1 prawa.
 */
function Leg({ s }: { s: -1 | 1 }) {
  const X = (dx: number) => 60 + s * dx;
  const hip: Pt = [X(9), 137.5];
  const knee: Pt = [X(7.4), 155];
  const ankle: Pt = [X(7.8), 169.5];
  return (
    <G>
      {/* kość udowa */}
      <Stroke d={`M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1] - 1}`} color={BONE} width={3.4} outline={1.3} />
      <Circle cx={hip[0] - s * 0.6} cy={hip[1]} r={2.9} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      {[-1.5, 1.5].map((dx) => (
        <Circle key={dx} cx={knee[0] + dx} cy={knee[1] - 0.6} r={2.2} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
      ))}
      {/* piszczel (przyśrodkowo) i strzałka (bocznie) */}
      <Stroke d={`M${knee[0] - s * 0.9} ${knee[1] + 2} L${ankle[0] - s * 0.9} ${ankle[1]}`} color={BONE} width={2.6} outline={1.2} />
      <Stroke d={`M${knee[0] + s * 2.5} ${knee[1] + 2.6} L${ankle[0] + s * 2.4} ${ankle[1] + 0.4}`} color={BONE} width={1.3} outline={0.9} />
      <Circle cx={knee[0] - s * 0.9} cy={knee[1] + 2} r={2.2} fill={BONE} stroke={OUTLINE} strokeWidth={1} />
      {/* rzepka */}
      <Ellipse cx={knee[0]} cy={knee[1] - 0.6} rx={1.9} ry={2.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />
      {/* stopa: palce (śródstopie + paliczki), stęp i kostki */}
      {[0, 1, 2, 3, 4].map((t) => {
        const base: Pt = [ankle[0] - s * 2.6 + s * t * 1.7, ankle[1] + 3];
        const d: Pt = [s * (t - 1.5) * 0.12, 1];
        const len = t === 0 ? [1.8, 1.2, 1] : [1.7, 0.9, 0.6, 0.5];
        return <Chain key={t} from={base} dir={d} lens={len} w={t === 0 ? 1.9 : 1.4} />;
      })}
      <Ellipse cx={ankle[0] + s * 0.6} cy={ankle[1] + 2.2} rx={4.6} ry={2.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      <Circle cx={ankle[0] - s * 1.6} cy={ankle[1] + 0.6} r={1.3} fill={BONE} stroke={OUTLINE} strokeWidth={0.9} />
      <Circle cx={ankle[0] + s * 2.6} cy={ankle[1] + 1} r={1.2} fill={BONE} stroke={OUTLINE} strokeWidth={0.9} />
    </G>
  );
}

function Eye({ cx, cy, mood, blink, wink }: { cx: number; cy: number; mood: KostekMood; blink: boolean; wink: boolean }) {
  if (mood === 'success') {
    // ^ ^ – oczy zmrużone ze szczęścia
    return (
      <Path
        d={`M${cx - 8} ${cy + 4} Q${cx} ${cy - 8} ${cx + 8} ${cy + 4}`}
        stroke={SOCKET}
        strokeWidth={3.6}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  if (blink || mood === 'sleep') {
    return (
      <Path
        d={`M${cx - 8} ${cy + 1} Q${cx} ${cy + 7} ${cx + 8} ${cy + 1}`}
        stroke={SOCKET}
        strokeWidth={3.2}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  if (wink) {
    // puszczone oczko
    return (
      <G>
        <Path
          d={`M${cx - 8} ${cy + 3} Q${cx} ${cy - 5} ${cx + 8} ${cy + 3}`}
          stroke={SOCKET}
          strokeWidth={3.6}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={`M${cx + 7} ${cy + 2} l3 -2.5`} stroke={SOCKET} strokeWidth={2} strokeLinecap="round" />
      </G>
    );
  }
  // przy nauce wzrok w dół (w laptopa), przy zamyśleniu – w górę
  const dy = mood === 'study' ? 2.8 : mood === 'warning' ? -2.2 : 0;
  const dx = mood === 'warning' ? 1.6 : 0;
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={9.2} ry={11} fill={SOCKET} />
      <Circle cx={cx + 3 + dx} cy={cy - 4 + dy} r={3.9} fill="#FFFFFF" />
      <Circle cx={cx - 3.4 + dx} cy={cy + 4.6 + dy} r={1.8} fill="#FFFFFF" opacity={0.9} />
    </G>
  );
}

function Mouth({ mood }: { mood: KostekMood }) {
  const teeth = (y: number, xs: number[]) =>
    xs.map((x) => <Path key={x} d={`M${x} ${y} l0 1.8`} stroke={OUTLINE} strokeWidth={0.8} />);
  switch (mood) {
    case 'success':
      return (
        <G>
          <Path d="M47.5 61 Q60 79 72.5 61 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M49.4 61.8 L70.6 61.8 L69.5 64.2 L50.5 64.2 Z" fill="#FFFFFF" />
          {teeth(62, [55, 60, 65])}
          <Ellipse cx={60} cy={70.2} rx={5} ry={2.7} fill={TONGUE} />
        </G>
      );
    case 'hello':
      return (
        <G>
          <Path d="M51 61 Q60 73 69 61 Z" fill={SOCKET} stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M52.6 61.8 L67.4 61.8 L66.6 63.8 L53.4 63.8 Z" fill="#FFFFFF" />
          {teeth(62, [56.5, 60, 63.5])}
          <Ellipse cx={60} cy={67.4} rx={3.8} ry={2} fill={TONGUE} />
        </G>
      );
    case 'warning':
      // „hmm…” – krzywa linia
      return <Path d="M53 65 Q56.5 62 60 65 Q63.5 68 67 64.5" stroke={SOCKET} strokeWidth={2.6} strokeLinecap="round" fill="none" />;
    case 'study':
      // skupienie – mały uśmiech
      return <Path d="M54.5 63.5 Q60 67.5 65.5 63.5" stroke={SOCKET} strokeWidth={2.6} strokeLinecap="round" fill="none" />;
    case 'sleep':
      return <Ellipse cx={60} cy={64.5} rx={2.6} ry={3} fill={SOCKET} />;
  }
}

/** Nakrycia głowy – rysowane na czaszce, pod oczami. */
function Hat({ accessory }: { accessory?: Accessory | null }) {
  switch (accessory) {
    case 'surgical-cap':
      return (
        <G>
          <Path
            d="M23 32 C23 10 40 0.5 60 0.5 C80 0.5 97 10 97 32 C85 24 73 21 60 21 C47 21 35 24 23 32 Z"
            fill="#5FC8C0"
            stroke={OUTLINE}
            strokeWidth={LINE}
            strokeLinejoin="round"
          />
          {[
            [44, 10],
            [60, 6],
            [76, 10],
            [52, 15],
            [68, 15],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.4} fill="#FFFFFF" opacity={0.85} />
          ))}
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path
            d="M43 14 L41 1 L51 8 L60 0 L69 8 L79 1 L77 14 Q60 10 43 14 Z"
            fill="#FFC542"
            stroke={OUTLINE}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Circle cx={60} cy={8} r={2} fill={TONGUE} stroke={OUTLINE} strokeWidth={0.9} />
        </G>
      );
    default:
      return null;
  }
}

function Glasses() {
  return (
    <G>
      {[44, 76].map((cx) => (
        <Circle key={cx} cx={cx} cy={42} r={12.6} fill="#FFFFFF" fillOpacity={0.16} stroke={OUTLINE} strokeWidth={2.6} />
      ))}
      <Path d="M56.6 41 Q60 38.4 63.4 41" stroke={OUTLINE} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d="M31.4 40 L22.5 37" stroke={OUTLINE} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M88.6 40 L97.5 37" stroke={OUTLINE} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M36 35 L40 31.5" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
      <Path d="M68 35 L72 31.5" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
    </G>
  );
}

function BowTie() {
  return (
    <G>
      <Path d="M60 83 L50 77.5 L50 88.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M60 83 L70 77.5 L70 88.5 Z" fill="#F25C7A" stroke={OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
      <Circle cx={60} cy={83} r={2.6} fill="#D93D60" stroke={OUTLINE} strokeWidth={1.2} />
    </G>
  );
}

function Head({ mood, blink, accessory }: { mood: KostekMood; blink: boolean; accessory?: Accessory | null }) {
  return (
    <G>
      {/* czaszka */}
      <Path
        d="M60 4 C84 4 99 19 99 38 C99 52 93 61 84 66 C80 72 71 76 60 76 C49 76 40 72 36 66 C27 61 21 52 21 38 C21 19 36 4 60 4 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={LINE + 0.4}
        strokeLinejoin="round"
      />
      {/* cień z prawej-dołu i blask */}
      <Path d="M96 44 C94 57 84 68 66 73.5 C80 72 92 62 96 44 Z" fill={BONE_SHADE} />
      <Path d="M30 24 Q37 11 51 8" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      {/* szwy czaszki */}
      <Path
        d="M47 6.5 L49.5 10 L47.5 13 L51 15.5 L49.5 19"
        stroke={OUTLINE}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={0.55}
      />
      <Path
        d="M78 8 L75.5 11.5 L78 14 L74.5 16.5"
        stroke={OUTLINE}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={0.55}
      />
      <Path d="M89 23 L85.5 24 L86 27.5" stroke={OUTLINE} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.45} />

      <Hat accessory={accessory} />

      {/* rumieńce */}
      <Ellipse cx={32.5} cy={56} rx={6} ry={3.4} fill={BLUSH} opacity={0.6} />
      <Ellipse cx={87.5} cy={56} rx={6} ry={3.4} fill={BLUSH} opacity={0.6} />

      <Eye cx={44} cy={42} mood={mood} blink={blink} wink={false} />
      <Eye cx={76} cy={42} mood={mood} blink={blink} wink={mood === 'hello'} />
      {(accessory === 'glasses' || mood === 'study') && <Glasses />}

      {/* uniesione brwi przy zamyśleniu */}
      {mood === 'warning' && (
        <G>
          <Path d="M36 27 Q43 23 51 26" stroke={OUTLINE} strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Path d="M69 28 Q76 26.5 83 28.5" stroke={OUTLINE} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        </G>
      )}

      {/* nosek */}
      <Path d="M60 57 C58.2 55.4 56.4 53.6 57.1 52.2 C57.8 50.9 59.2 51.3 60 52.3 C60.8 51.3 62.2 50.9 62.9 52.2 C63.6 53.6 61.8 55.4 60 57 Z" fill={SOCKET} />

      <Mouth mood={mood} />
    </G>
  );
}

function Vertebra({ y, w = 5, h = 3.2, wings = 0 }: { y: number; w?: number; h?: number; wings?: number }) {
  return (
    <G>
      {wings > 0 && <Seg a={[60 - w / 2 - wings, y + h / 2]} b={[60 + w / 2 + wings, y + h / 2]} w={1.1} />}
      <Rect x={60 - w / 2} y={y} width={w} height={h} rx={1.2} fill={BONE} stroke={OUTLINE} strokeWidth={1} />
    </G>
  );
}

/**
 * Rozpięty fartuch, a pod nim szkielet tułowia jak w atlasie:
 * kręgi szyjne, 12 piersiowych za mostkiem, 12 par żeber (7 prawdziwych do mostka,
 * 3 rzekome do łuku żebrowego, 2 wolne – schowane pod fartuchem), mostek z rękojeścią
 * i wyrostkiem mieczykowatym, obojczyki, 5 kręgów lędźwiowych, kość krzyżowa z guziczną
 * i miednica z otworami zasłonionymi i panewkami.
 */
function Body() {
  const ribs = [];
  for (let i = 0; i < 12; i++) {
    const trueRib = i < 7;
    const y = trueRib ? 84.4 + i * 3.4 : 108.2 + (i - 7) * 2.6;
    const start = trueRib ? 2.1 : 3.4 + (i - 7) * 1.8;
    const reach = i < 10 ? 15 : 9;
    for (const s of [-1, 1]) {
      const x0 = 60 + s * start;
      ribs.push(
        <Stroke
          key={`${i}-${s}`}
          d={`M${x0} ${y} C${60 + s * (start + 5)} ${y - 2} ${60 + s * (reach - 3)} ${y - 0.5} ${60 + s * reach} ${y + 5}`}
          color={BONE}
          width={1.7}
          outline={0.8}
        />,
      );
    }
  }
  const half = (
    <G>
      <Path
        d="M58.6 126.5 C54 121.5 47 121 46 125.5 C45.6 129.4 47.6 132.6 49.6 134.6 C48.8 138 50.6 141 54.6 141.4 L59.2 141.4 L59.2 136.6 C58.6 133 58.8 129.6 58.6 126.5 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {/* otwór zasłoniony i panewka */}
      <Path d="M54.2 135.8 C56.4 136 57.4 138 56.6 139.4 C55.6 140.4 53.4 139.6 53.2 137.8 C53.1 136.7 53.5 135.9 54.2 135.8 Z" fill={INSIDE} opacity={0.75} />
      <Path d="M48.6 128 Q51 126.4 54 127.4" stroke={BONE_SHADE} strokeWidth={1} fill="none" strokeLinecap="round" />
    </G>
  );
  return (
    <G>
      {/* sylwetka fartucha (tył) i ciemne wnętrze */}
      <Path
        d="M45 79 C39 81 34.5 85 33.5 93 L30.5 139 Q30.5 143.5 35 143.5 L85 143.5 Q89.5 143.5 89.5 139 L86.5 93 C85.5 85 81 81 75 79 Z"
        fill={INSIDE}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />

      {/* kręgi szyjne i piersiowe (za mostkiem) */}
      {[76.4, 78.8].map((y) => (
        <Vertebra key={y} y={y} w={4.2} h={2.2} />
      ))}
      {Array.from({ length: 12 }, (_, i) => 81.4 + i * 2.45).map((y) => (
        <Vertebra key={y} y={y} w={4.4} h={2.2} />
      ))}
      {ribs}
      {/* mostek: rękojeść, trzon, wyrostek mieczykowaty */}
      <Path d="M57.2 82.6 L62.8 82.6 L62 87.4 L58 87.4 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      <Path d="M58.1 87.8 L61.9 87.8 L61.5 103 L58.5 103 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      <Path d="M58.9 103.4 L61.1 103.4 L60 106.6 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1} strokeLinejoin="round" />
      {/* obojczyki */}
      <Stroke d="M58 83.2 C54.5 81 50 84.6 44 82.4" color={BONE} width={2} outline={1} />
      <Stroke d="M62 83.2 C65.5 81 70 84.6 76 82.4" color={BONE} width={2} outline={1} />
      {/* 5 kręgów lędźwiowych z wyrostkami poprzecznymi */}
      {[112, 114.9, 117.8, 120.7, 123.6].map((y) => (
        <Vertebra key={y} y={y} w={5.4} h={2.5} wings={2.2} />
      ))}
      {/* miednica: dwie kości biodrowe + kość krzyżowa z guziczną */}
      {half}
      <G transform="translate(120 0) scale(-1 1)">{half}</G>
      <Path d="M56.4 126.6 L63.6 126.6 L62.2 135.4 L60 139 L57.8 135.4 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      {[129.2, 132, 134.6].map((y, i) => (
        <Path key={y} d={`M${57.6 + i * 0.5} ${y} L${62.4 - i * 0.5} ${y}`} stroke={OUTLINE} strokeWidth={0.6} opacity={0.6} />
      ))}
      <Circle cx={60} cy={140.2} r={0.9} fill={BONE} stroke={OUTLINE} strokeWidth={0.7} />

      {/* poły fartucha na wierzchu */}
      <Path
        d="M45 79 C39 81 34.5 85 33.5 93 L30.5 139 Q30.5 143.5 35 143.5 L47 143.5 L53 100 L47 80 Z"
        fill={COAT}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Path
        d="M75 79 C81 81 85.5 85 86.5 93 L89.5 139 Q89.5 143.5 85 143.5 L73 143.5 L67 100 L73 80 Z"
        fill={COAT}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Path d="M35 98 L33 139 Q33 141 35.5 141 L39 141 L39.5 100 Z" fill={COAT_SHADE} />
      <Path d="M85 98 L87 139 Q87 141 84.5 141 L81 141 L80.5 100 Z" fill={COAT_SHADE} />
      {/* klapy */}
      <Path d="M47 80 L53 100 L45.5 94 L42 84 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M73 80 L67 100 L74.5 94 L78 84 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      {/* kieszenie */}
      <Rect x={36} y={118} width={11} height={9.5} rx={2} fill={COAT} stroke={OUTLINE} strokeWidth={1.6} />
      <Rect x={73} y={118} width={11} height={9.5} rx={2} fill={COAT} stroke={OUTLINE} strokeWidth={1.6} />
    </G>
  );
}

/** Turkusowy stetoskop przewieszony przez szyję. */
function Stethoscope() {
  return (
    <G>
      <Stroke d="M49 81 C52 77.5 68 77.5 71 81" color={TUBE} width={2.8} outline={1.4} />
      {/* lewa: rurka + głowica */}
      <Stroke d="M49 81 C45 90 44.5 97 46.5 104" color={TUBE} width={2.8} outline={1.4} />
      <Rect x={44.8} y={103.5} width={3.6} height={3.4} rx={0.8} fill={METAL} stroke={OUTLINE} strokeWidth={1.1} />
      <Circle cx={46.6} cy={111} r={5} fill={METAL} stroke={OUTLINE} strokeWidth={1.6} />
      <Circle cx={46.6} cy={111} r={2.5} fill={TUBE} stroke={TUBE_DARK} strokeWidth={0.8} />
      {/* prawa: rurka rozdziela się na słuchawki */}
      <Stroke d="M71 81 C74.5 88 75 93 73 98" color={TUBE} width={2.8} outline={1.4} />
      {['M73 98 L69.5 106', 'M73 98 L76.5 106'].map((d) => (
        <Stroke key={d} d={d} color={METAL} width={1.6} outline={1.1} />
      ))}
      <Circle cx={69.2} cy={107} r={2} fill={OUTLINE} />
      <Circle cx={76.8} cy={107} r={2} fill={OUTLINE} />
    </G>
  );
}

type ArmPose = { upper: number; fore: number; thumb: 1 | -1 };

function armPoses(mood: KostekMood, wiggle: number): [ArmPose, ArmPose] {
  switch (mood) {
    case 'success':
      // obie ręce w górze, dłonie otwarte, kciuki do środka
      return [
        { upper: 124 + wiggle * 8, fore: 160 + wiggle * 16, thumb: 1 },
        { upper: 124 + wiggle * 8, fore: 160 + wiggle * 16, thumb: -1 },
      ];
    case 'hello':
      // lewa ręka na biodrze, prawą macha
      return [
        { upper: 38, fore: -38, thumb: -1 },
        { upper: 72, fore: 150 + wiggle * 24, thumb: -1 },
      ];
    case 'warning':
      // palec wskazujący przy brodzie – „hmm…”
      return [
        { upper: 14, fore: 6, thumb: 1 },
        { upper: -28, fore: -166, thumb: 1 },
      ];
    case 'study':
      // obie ręce na laptopie (dłonie rysuje Laptop)
      return [
        { upper: 16, fore: -56, thumb: 1 },
        { upper: 16, fore: -56, thumb: 1 },
      ];
    case 'sleep':
      // ręce złożone na książkach (dłonie rysuje Books)
      return [
        { upper: 22, fore: -70, thumb: 1 },
        { upper: 22, fore: -70, thumb: 1 },
      ];
  }
}

/** Laptop z logo-kostką (nauka) – pokrywa przodem, dłonie na brzegach. */
function Laptop() {
  return (
    <G>
      <Path d="M38 113 L82 113 L86 119 L34 119 Z" fill={METAL} stroke={OUTLINE} strokeWidth={LINE} strokeLinejoin="round" />
      <Rect x={41} y={92} width={38} height={22} rx={3} fill={TUBE} stroke={OUTLINE} strokeWidth={LINE} />
      {/* logo: kostka */}
      <Path d="M54.5 103 L65.5 103" stroke={COAT} strokeWidth={2.6} strokeLinecap="round" />
      {[
        [54.2, 101.4],
        [54.2, 104.6],
        [65.8, 101.4],
        [65.8, 104.6],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} fill={COAT} />
      ))}
      <Hand wrist={[40.5, 118]} dir={[0, -1]} thumb={1} pose="grip" />
      <Hand wrist={[79.5, 118]} dir={[0, -1]} thumb={-1} pose="grip" />
    </G>
  );
}

/** Stos turkusowych książek obok nóg (nauka). */
function SideBooks() {
  return (
    <G>
      <Rect x={88} y={164} width={27} height={9} rx={2} fill={TUBE_DARK} stroke={OUTLINE} strokeWidth={1.8} />
      <Rect x={91} y={155} width={22} height={9} rx={2} fill={TUBE} stroke={OUTLINE} strokeWidth={1.8} />
      <Path d="M94 158.5 L108 158.5" stroke={COAT} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M92 168.5 L110 168.5" stroke={COAT} strokeWidth={1.4} strokeLinecap="round" />
    </G>
  );
}

/** Stos książek, na którym śpi Kostek – złożone dłonie na wierzchu. */
function Books() {
  return (
    <G>
      <Rect x={30} y={108} width={60} height={11} rx={2.6} fill={TUBE_DARK} stroke={OUTLINE} strokeWidth={LINE} />
      <Rect x={34} y={97} width={52} height={11} rx={2.6} fill={TUBE} stroke={OUTLINE} strokeWidth={LINE} />
      <Rect x={36} y={88} width={48} height={9} rx={2.4} fill={COAT} stroke={OUTLINE} strokeWidth={LINE} />
      <Path d="M36 92.5 L84 92.5" stroke={COAT_SHADE} strokeWidth={1.2} />
      <Path d="M40 102.5 L80 102.5" stroke={COAT} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M36 113.5 L84 113.5" stroke={COAT} strokeWidth={1.6} strokeLinecap="round" />
      <Hand wrist={[40, 90.5]} dir={[1, 0]} thumb={1} />
      <Hand wrist={[80, 90.5]} dir={[-1, 0]} thumb={-1} />
    </G>
  );
}

/** „Z z z” nad głową śpiącego Kostka. */
function Zzz() {
  return (
    <G>
      <Path d="M98 22 L106 22 L98 30 L106 30" stroke={TUBE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M107 9 L113 9 L107 15 L113 15" stroke={TUBE} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.75} />
      <Path d="M100 1 L104 1 L100 5 L104 5" stroke={TUBE} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.5} />
    </G>
  );
}

/** Turkusowy znak zapytania (zamyślenie). */
function Question() {
  const d = 'M101 10 Q101 3 107 3 Q113 3 113 9 Q113 13 108 15 L107.5 19';
  return (
    <G>
      <Path d={d} stroke={OUTLINE} strokeWidth={6.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={TUBE} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={107.5} cy={25.5} r={2.8} fill={TUBE} stroke={OUTLINE} strokeWidth={1.4} />
    </G>
  );
}

/** Czerwone kreski radości wokół głowy. */
function Burst() {
  const lines: [number, number, number][] = [
    [196, 45, 53],
    [214, 46, 52],
    [176, 45, 51],
    [-16, 45, 53],
    [-34, 46, 52],
    [4, 45, 51],
  ];
  return (
    <G>
      {lines.map(([a, r0, r1]) => {
        const c = Math.cos(rad(a));
        const s = Math.sin(rad(a));
        return (
          <Path
            key={a}
            d={`M${60 + r0 * c} ${36 + r0 * s} L${60 + r1 * c} ${36 + r1 * s}`}
            stroke={BURST}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        );
      })}
      <Path d="M10 92 l1.6 -4 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 Z" fill="#FFC542" />
      <Path d="M106 96 l1.3 -3.2 l1.3 3.2 l3.2 1.3 l-3.2 1.3 l-1.3 3.2 l-1.3 -3.2 l-3.2 -1.3 Z" fill="#FFC542" />
    </G>
  );
}

export function KostekSvg({ mood, size, framing = 'full', blink = false, wiggle = 0, accessory = null }: KostekRendererProps) {
  const [left, right] = armPoses(mood, wiggle);
  // przechylenie głowy: zamyślone przy niepokoju, opada we śnie, kołysze się przy machaniu
  const tilt =
    mood === 'warning'
      ? -8
      : mood === 'sleep'
        ? 12
        : mood === 'study'
          ? 4
          : mood === 'hello'
            ? 3 + wiggle * 3
            : wiggle * 4;

  const handsFree = mood !== 'study' && mood !== 'sleep';
  const arms = (
    <G>
      <Arm shoulder={[37, 89]} side={-1} pose={left} hand={handsFree} />
      <Arm shoulder={[83, 89]} side={1} pose={right} hand={handsFree} handPose={mood === 'warning' ? 'point' : 'open'} />
    </G>
  );

  return (
    <Svg width={size} height={(size * VIEW_HEIGHT[framing]) / 120} viewBox={`0 0 120 ${VIEW_HEIGHT[framing]}`}>
      {/* cień */}
      <Ellipse cx={60} cy={177} rx={26} ry={3.2} fill="#000000" opacity={0.1} />

      {mood === 'success' && <Burst />}
      {mood === 'study' && <SideBooks />}

      {/* nogi */}
      <Leg s={-1} />
      <Leg s={1} />

      <Body />
      <Stethoscope />
      {accessory === 'bowtie' && <BowTie />}

      {mood === 'sleep' ? (
        <G>
          {arms}
          <Books />
          {/* głowa opada na książki */}
          <G transform={`translate(0 8) rotate(${tilt} 60 76)`}>
            <Head mood={mood} blink={blink} accessory={accessory} />
          </G>
          <Zzz />
        </G>
      ) : (
        <G>
          <G transform={`rotate(${tilt} 60 76)`}>
            <Head mood={mood} blink={blink} accessory={accessory} />
          </G>
          {mood === 'warning' && <Question />}
          {arms}
          {mood === 'study' && <Laptop />}
        </G>
      )}
    </Svg>
  );
}
