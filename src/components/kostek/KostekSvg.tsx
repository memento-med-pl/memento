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

function Bone({ from, to, width = 3.6 }: { from: Pt; to: Pt; width?: number }) {
  return (
    <G>
      <Stroke d={`M${from[0]} ${from[1]} L${to[0]} ${to[1]}`} color={BONE} width={width} outline={1.4} />
      <Circle cx={from[0]} cy={from[1]} r={width * 0.85} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
      <Circle cx={to[0]} cy={to[1]} r={width * 0.85} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
    </G>
  );
}

/** Kościana dłoń: okrągłe śródręcze + trzy paluszki (albo wskazujący palec) w kierunku `dir`. */
function Hand({ at, dir, point = false }: { at: Pt; dir: Pt; point?: boolean }) {
  const px = -dir[1];
  const py = dir[0];
  return (
    <G>
      {point ? (
        <Bone from={at} to={move(at, dir, 8)} width={2.2} />
      ) : (
        [-1, 0, 1].map((k) => {
          const tip = move([at[0] + px * k * 2.7, at[1] + py * k * 2.7], dir, 3.8 - Math.abs(k) * 0.7);
          return <Circle key={k} cx={tip[0]} cy={tip[1]} r={2} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />;
        })
      )}
      <Circle cx={at[0]} cy={at[1]} r={4.3} fill={BONE} stroke={OUTLINE} strokeWidth={1.6} />
    </G>
  );
}

/** Ręka w rękawie fartucha: ramię + przedramię, mankiet i kościana dłoń. */
function Arm({
  shoulder,
  side,
  upper,
  fore,
  hand = true,
  point = false,
}: {
  shoulder: Pt;
  side: -1 | 1;
  upper: number;
  fore: number;
  hand?: boolean;
  point?: boolean;
}) {
  const elbow = move(shoulder, dirOf(side, upper), 15);
  const fd = dirOf(side, fore);
  const cuff = move(elbow, fd, 11);
  const wrist = move(cuff, fd, 3);
  const palm = move(wrist, fd, 3);
  return (
    <G>
      {hand && <Bone from={cuff} to={wrist} width={2.6} />}
      <Stroke d={`M${shoulder[0]} ${shoulder[1]} L${elbow[0]} ${elbow[1]} L${cuff[0]} ${cuff[1]}`} color={COAT} width={8.4} />
      <Circle cx={cuff[0]} cy={cuff[1]} r={4.6} fill={COAT_SHADE} stroke={OUTLINE} strokeWidth={1.6} />
      {hand && <Hand at={palm} dir={fd} point={point} />}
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

function Vertebra({ y, w = 5, h = 3.2 }: { y: number; w?: number; h?: number }) {
  return <Rect x={60 - w / 2} y={y} width={w} height={h} rx={1.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.1} />;
}

/** Rozpięty fartuch z żebrami, kręgosłupem i miednicą w środku. */
function Body() {
  const ribs = [];
  for (let i = 0; i < 4; i++) {
    const y = 89 + i * 6;
    const out = 9.5 - i * 0.8;
    for (const side of [-1, 1]) {
      const x0 = 60 + side * 2;
      const x1 = 60 + side * out;
      ribs.push(
        <Stroke
          key={`${i}-${side}`}
          d={`M${x0} ${y} Q${x1 + side * 1.5} ${y - 1} ${x1} ${y + 4}`}
          color={BONE}
          width={2.2}
          outline={1.1}
        />,
      );
    }
  }
  return (
    <G>
      {/* sylwetka fartucha */}
      <Path
        d="M45 79 C39 81 34.5 85 33.5 93 L30.5 139 Q30.5 143.5 35 143.5 L85 143.5 Q89.5 143.5 89.5 139 L86.5 93 C85.5 85 81 81 75 79 Z"
        fill={COAT}
        stroke={OUTLINE}
        strokeWidth={LINE}
        strokeLinejoin="round"
      />
      <Path d="M35 98 L33 139 Q33 141 35.5 141 L39 141 L39.5 100 Z" fill={COAT_SHADE} />
      <Path d="M85 98 L87 139 Q87 141 84.5 141 L81 141 L80.5 100 Z" fill={COAT_SHADE} />
      {/* środek – rozpięty */}
      <Path d="M47 80 L53.5 102 L50.5 143.5 L69.5 143.5 L66.5 102 L73 80 Z" fill={INSIDE} stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" />
      {[84, 88.5, 93, 97.5, 102, 106.5, 111, 115.5, 120].map((y) => (
        <Vertebra key={y} y={y} w={4.6} h={3.4} />
      ))}
      {ribs}
      {/* mostek */}
      <Path d="M58.4 84.5 L61.6 84.5 L61.2 104 L60 106.5 L58.8 104 Z" fill={BONE} stroke={OUTLINE} strokeWidth={1.1} strokeLinejoin="round" />
      {/* miednica */}
      <Path
        d="M60 127 C57 125 52.5 125 51.5 128.5 C51 133 53.5 137 57 138.5 L58.5 138.5 L60 134.5 L61.5 138.5 L63 138.5 C66.5 137 69 133 68.5 128.5 C67.5 125 63 125 60 127 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {/* klapy */}
      <Path d="M47 80 L53.5 102 L45.5 95 L42 84 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M73 80 L66.5 102 L74.5 95 L78 84 Z" fill={COAT} stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      {/* kieszenie */}
      <Rect x={36} y={118} width={11.5} height={9.5} rx={2} fill={COAT} stroke={OUTLINE} strokeWidth={1.6} />
      <Rect x={72.5} y={118} width={11.5} height={9.5} rx={2} fill={COAT} stroke={OUTLINE} strokeWidth={1.6} />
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

type ArmPose = { upper: number; fore: number };
const REST: ArmPose = { upper: 14, fore: 6 };

function armPoses(mood: KostekMood, wiggle: number): [ArmPose, ArmPose] {
  switch (mood) {
    case 'success': {
      const up: ArmPose = { upper: 124 + wiggle * 8, fore: 160 + wiggle * 16 };
      return [up, up];
    }
    case 'hello':
      // lewa ręka na biodrze, prawą macha
      return [
        { upper: 38, fore: -38 },
        { upper: 72, fore: 150 + wiggle * 24 },
      ];
    case 'warning':
      // palec przy brodzie – „hmm…”
      return [REST, { upper: -28, fore: -166 }];
    case 'study':
      // obie ręce na klawiaturze laptopa (dłonie rysuje Laptop)
      return [
        { upper: 16, fore: -56 },
        { upper: 16, fore: -56 },
      ];
    case 'sleep':
      // ręce złożone na książkach (dłonie rysuje Books)
      return [
        { upper: 22, fore: -70 },
        { upper: 22, fore: -70 },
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
      {[40.5, 79.5].map((x) => (
        <Hand key={x} at={[x, 113]} dir={[0, -1]} />
      ))}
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
      {[45, 75].map((x) => (
        <Hand key={x} at={[x, 89]} dir={[x < 60 ? 1 : -1, 0]} />
      ))}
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

  const hips: [Pt, Pt] = [
    [53.5, 141],
    [66.5, 141],
  ];
  const knees: [Pt, Pt] = [
    [52.5, 156],
    [67.5, 156],
  ];
  const ankles: [Pt, Pt] = [
    [51.5, 169],
    [68.5, 169],
  ];

  const handsFree = mood !== 'study' && mood !== 'sleep';
  const arms = (
    <G>
      <Arm shoulder={[37, 89]} side={-1} upper={left.upper} fore={left.fore} hand={handsFree} />
      <Arm shoulder={[83, 89]} side={1} upper={right.upper} fore={right.fore} hand={handsFree} point={mood === 'warning'} />
    </G>
  );

  return (
    <Svg width={size} height={(size * VIEW_HEIGHT[framing]) / 120} viewBox={`0 0 120 ${VIEW_HEIGHT[framing]}`}>
      {/* cień */}
      <Ellipse cx={60} cy={177} rx={26} ry={3.2} fill="#000000" opacity={0.1} />

      {mood === 'success' && <Burst />}
      {mood === 'study' && <SideBooks />}

      {/* nogi */}
      {[0, 1].map((i) => (
        <G key={i}>
          <Bone from={hips[i]} to={knees[i]} width={4} />
          <Bone from={knees[i]} to={ankles[i]} width={3.4} />
          <Ellipse
            cx={ankles[i][0] + (i === 0 ? -3 : 3)}
            cy={ankles[i][1] + 3.6}
            rx={7}
            ry={3.8}
            fill={BONE}
            stroke={OUTLINE}
            strokeWidth={1.8}
          />
        </G>
      ))}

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
