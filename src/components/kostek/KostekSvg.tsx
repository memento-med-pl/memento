// Kostek – statyczna ilustracja SVG (oryginalny projekt).
// Wersja „bardziej realistyczna”: anatomicznie poprawne kości (czaszka z oczodołami
// i żuchwą, obojczyki, mostek, żebra, kręgosłup, miednica, kości długie),
// ale z przyjazną mimiką.
//
// Ten plik to tylko „renderer”. Żeby podmienić na animację Rive, wystarczy
// napisać KostekRive.tsx z tymi samymi propsami (KostekRendererProps)
// i zmienić import w Kostek.tsx.

import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { KostekMood } from '@/lib/messages';

export type KostekFraming = 'full' | 'bust';

export type KostekRendererProps = {
  mood: KostekMood;
  size: number;
  /** full = cała postać, bust = głowa i tułów (do małych miejsc). */
  framing?: KostekFraming;
};

const VIEW_HEIGHT: Record<KostekFraming, number> = { full: 200, bust: 120 };

const BONE = '#F5ECDD';
const BONE_SHADE = '#E2D3BC';
const OUTLINE = '#4A4058';
const SOCKET = '#2F2838';
const BLUSH = '#FF9FB2';
const SWEAT = '#7CC4FF';

type Pt = [number, number];

/** Kość długa: trzon + nasady (zgrubienia) na końcach. */
function LongBone({ from, to, width = 3.4 }: { from: Pt; to: Pt; width?: number }) {
  const d = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <G>
      <Path d={d} stroke={OUTLINE} strokeWidth={width + 2.6} strokeLinecap="round" />
      <Path d={d} stroke={BONE} strokeWidth={width} strokeLinecap="round" />
      <Circle cx={from[0]} cy={from[1]} r={width * 0.95} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
      <Circle cx={to[0]} cy={to[1]} r={width * 0.95} fill={BONE} stroke={OUTLINE} strokeWidth={1.3} />
    </G>
  );
}

/** Przedramię / podudzie: dwie równoległe kości (promieniowa+łokciowa, piszczel+strzałka). */
function PairedBones({ from, to, gap = 2.2, thick = 2.6, thin = 1.8 }: { from: Pt; to: Pt; gap?: number; thick?: number; thin?: number }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * gap;
  const ny = (dx / len) * gap;
  const line = (o: number, w: number) => {
    const d = `M${from[0] + nx * o} ${from[1] + ny * o} L${to[0] + nx * o} ${to[1] + ny * o}`;
    return (
      <G key={o}>
        <Path d={d} stroke={OUTLINE} strokeWidth={w + 2.2} strokeLinecap="round" />
        <Path d={d} stroke={BONE} strokeWidth={w} strokeLinecap="round" />
      </G>
    );
  };
  return <G>{[line(-0.6, thick), line(0.8, thin)]}</G>;
}

/** Dłoń: śródręcze + 4 palce, skierowana wzdłuż przedramienia. */
function Hand({ wrist, dir, spread = 1 }: { wrist: Pt; dir: Pt; spread?: number }) {
  const len = Math.hypot(dir[0], dir[1]) || 1;
  const ux = dir[0] / len;
  const uy = dir[1] / len;
  const px = -uy;
  const py = ux;
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((k, i) => {
    const bx = wrist[0] + ux * 4 + px * k * 1.6 * spread;
    const by = wrist[1] + uy * 4 + py * k * 1.6 * spread;
    const l = i === 0 || i === 3 ? 5 : 6.2;
    const ex = bx + (ux + px * k * 0.18 * spread) * l;
    const ey = by + (uy + py * k * 0.18 * spread) * l;
    const d = `M${bx} ${by} L${ex} ${ey}`;
    return (
      <G key={k}>
        <Path d={d} stroke={OUTLINE} strokeWidth={3.4} strokeLinecap="round" />
        <Path d={d} stroke={BONE} strokeWidth={1.4} strokeLinecap="round" />
      </G>
    );
  });
  return (
    <G>
      {fingers}
      <Ellipse
        cx={wrist[0] + ux * 3}
        cy={wrist[1] + uy * 3}
        rx={3.6}
        ry={3}
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.3}
      />
    </G>
  );
}

function Foot({ ankle, side }: { ankle: Pt; side: -1 | 1 }) {
  const [x, y] = ankle;
  const d = `M${x - 2 * side} ${y - 1} C${x + 2 * side} ${y - 3} ${x + 9 * side} ${y + 1} ${x + 10 * side} ${y + 3.5} C${x + 8 * side} ${y + 5} ${x - 1 * side} ${y + 5} ${x - 3 * side} ${y + 3} Z`;
  return <Path d={d} fill={BONE} stroke={OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />;
}

/** Żebra: 6 par łuków od kręgosłupa. */
function Ribs() {
  const ribs = [];
  for (let i = 0; i < 6; i++) {
    const y = 89 + i * 4.6;
    const out = 19 - i * 1.1; // żebra niższe są krótsze
    const drop = 6 + i * 0.6;
    const left = `M58 ${y} C${60 - out - 4} ${y - 3} ${60 - out - 3} ${y + drop - 2} ${60 - out + 3} ${y + drop}`;
    const right = `M62 ${y} C${60 + out + 4} ${y - 3} ${60 + out + 3} ${y + drop - 2} ${60 + out - 3} ${y + drop}`;
    for (const d of [left, right]) {
      ribs.push(
        <G key={`${i}-${d.length}-${d[1]}`}>
          <Path d={d} stroke={OUTLINE} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={d} stroke={BONE} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>,
      );
    }
  }
  return <G>{ribs}</G>;
}

function Vertebra({ y, w = 7, h = 3.8 }: { y: number; w?: number; h?: number }) {
  return <Rect x={60 - w / 2} y={y} width={w} height={h} rx={1.6} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />;
}

/** Oczodół z „oczkiem” – źródło sympatii Kostka. */
function Orbit({ cx, cy, mood }: { cx: number; cy: number; mood: KostekMood }) {
  // lekko kanciasty, anatomiczny kształt oczodołu
  const socket = `M${cx - 7.5} ${cy - 2} C${cx - 7.5} ${cy - 7} ${cx - 3} ${cy - 8} ${cx} ${cy - 8} C${cx + 4} ${cy - 8} ${cx + 7.5} ${cy - 6} ${cx + 7.5} ${cy - 1} C${cx + 7.5} ${cy + 5} ${cx + 4} ${cy + 7.5} ${cx} ${cy + 7.5} C${cx - 4.5} ${cy + 7.5} ${cx - 7.5} ${cy + 4} ${cx - 7.5} ${cy - 2} Z`;
  if (mood === 'celebrating') {
    return (
      <G>
        <Path d={socket} fill={SOCKET} />
        <Path
          d={`M${cx - 4.5} ${cy + 1.5} Q${cx} ${cy - 4.5} ${cx + 4.5} ${cy + 1.5}`}
          stroke="#FFFFFF"
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </G>
    );
  }
  const lookY = mood === 'worried' ? 1 : 0;
  return (
    <G>
      <Path d={socket} fill={SOCKET} />
      <Circle cx={cx + 2} cy={cy - 2.5 + lookY} r={2.4} fill="#FFFFFF" />
      <Circle cx={cx - 2.4} cy={cy + 2.6 + lookY} r={1} fill="#FFFFFF" opacity={0.9} />
    </G>
  );
}

export function KostekSvg({ mood, size, framing = 'full' }: KostekRendererProps) {
  const celebrating = mood === 'celebrating';
  const jawDrop = celebrating ? 4 : mood === 'worried' ? 1 : 0;

  // ręce: bark → łokieć → nadgarstek
  const arms: { shoulder: Pt; elbow: Pt; wrist: Pt; side: -1 | 1 }[] = celebrating
    ? [
        { shoulder: [41, 86], elbow: [28, 72], wrist: [22, 52], side: -1 },
        { shoulder: [79, 86], elbow: [92, 72], wrist: [98, 52], side: 1 },
      ]
    : mood === 'happy'
      ? [
          { shoulder: [41, 86], elbow: [35, 110], wrist: [33, 132], side: -1 },
          // prawą ręką macha
          { shoulder: [79, 86], elbow: [95, 100], wrist: [101, 78], side: 1 },
        ]
      : [
          { shoulder: [41, 86], elbow: [35, 110], wrist: [33, 132], side: -1 },
          { shoulder: [79, 86], elbow: [85, 110], wrist: [87, 132], side: 1 },
        ];

  return (
    <Svg width={size} height={(size * VIEW_HEIGHT[framing]) / 120} viewBox={`0 0 120 ${VIEW_HEIGHT[framing]}`}>
      {/* cień */}
      <Ellipse cx={60} cy={196} rx={30} ry={3} fill="#000000" opacity={0.08} />

      {celebrating && (
        <G>
          <Rect x={8} y={20} width={5} height={9} rx={1.5} fill="#6D5DFC" transform="rotate(-20 10 24)" />
          <Circle cx={108} cy={22} r={3} fill="#FFC542" />
          <Rect x={104} y={86} width={5} height={9} rx={1.5} fill={BLUSH} transform="rotate(25 106 90)" />
          <Circle cx={12} cy={90} r={2.6} fill="#3DD68C" />
          <Rect x={92} y={6} width={4} height={7} rx={1.5} fill="#3DD68C" transform="rotate(15 94 9)" />
          <Circle cx={26} cy={8} r={2.2} fill="#FF7A59" />
          <Circle cx={112} cy={60} r={2} fill="#6D5DFC" />
        </G>
      )}

      {/* nogi: biodro → kolano → kostka */}
      <LongBone from={[51, 146]} to={[49, 168]} width={4} />
      <LongBone from={[69, 146]} to={[71, 168]} width={4} />
      <PairedBones from={[49, 170]} to={[48, 189]} />
      <PairedBones from={[71, 170]} to={[72, 189]} />
      <Ellipse cx={49} cy={169.5} rx={3.6} ry={2.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      <Ellipse cx={71} cy={169.5} rx={3.6} ry={2.4} fill={BONE} stroke={OUTLINE} strokeWidth={1.2} />
      <Foot ankle={[48, 190]} side={-1} />
      <Foot ankle={[72, 190]} side={1} />

      {/* kręgosłup lędźwiowy */}
      {[113, 117.8, 122.6, 127.4].map((y) => (
        <Vertebra key={y} y={y} w={8} h={4} />
      ))}

      {/* miednica */}
      <Path
        d="M60 131 C54 128 45 126 41 130 C38 135 41 142 48 145 L53 148 C56 146 59 143 60 140 C61 143 64 146 67 148 L72 145 C79 142 82 135 79 130 C75 126 66 128 60 131 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path d="M56 132 L60 141 L64 132 Z" fill={BONE_SHADE} stroke={OUTLINE} strokeWidth={1} strokeLinejoin="round" />
      <Ellipse cx={51} cy={141} rx={2.6} ry={2} fill={BONE_SHADE} stroke={OUTLINE} strokeWidth={0.9} />
      <Ellipse cx={69} cy={141} rx={2.6} ry={2} fill={BONE_SHADE} stroke={OUTLINE} strokeWidth={0.9} />

      {/* klatka piersiowa */}
      <Ribs />
      {[86, 90.6, 95.2, 99.8, 104.4, 109].map((y) => (
        <Vertebra key={y} y={y} w={5} h={3.4} />
      ))}
      {/* mostek */}
      <Path
        d="M57.6 86 L62.4 86 L62 106 L60 110 L58 106 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />

      {/* ręce */}
      {arms.map(({ shoulder, elbow, wrist, side }) => (
        <G key={side}>
          <LongBone from={shoulder} to={elbow} width={3.4} />
          <PairedBones from={elbow} to={wrist} gap={1.8} thick={2.2} thin={1.5} />
          <Hand wrist={wrist} dir={[wrist[0] - elbow[0], wrist[1] - elbow[1]]} />
        </G>
      ))}

      {/* obojczyki + łopatki (barki) */}
      <Path d="M58 85 C52 82 46 84 41 85" stroke={OUTLINE} strokeWidth={4.4} strokeLinecap="round" fill="none" />
      <Path d="M58 85 C52 82 46 84 41 85" stroke={BONE} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d="M62 85 C68 82 74 84 79 85" stroke={OUTLINE} strokeWidth={4.4} strokeLinecap="round" fill="none" />
      <Path d="M62 85 C68 82 74 84 79 85" stroke={BONE} strokeWidth={2.2} strokeLinecap="round" fill="none" />

      {/* odcinek szyjny */}
      {[72, 76, 80].map((y) => (
        <Vertebra key={y} y={y} w={6} h={3.2} />
      ))}

      {/* żuchwa (opada przy świętowaniu) */}
      <G transform={`translate(0 ${jawDrop})`}>
        <Path
          d="M39 50 L41.5 61 C44 68 51 72 60 72 C69 72 76 68 78.5 61 L81 50 L77.5 51.5 L75.5 58 C72 62 66 63.5 60 63.5 C54 63.5 48 62 44.5 58 L42.5 51.5 Z"
          fill={BONE}
          stroke={OUTLINE}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {/* dolne zęby */}
        <Path d="M48 59.5 Q60 64.5 72 59.5 L72 62 Q60 67 48 62 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1} />
        {[52, 56, 60, 64, 68].map((x) => (
          <Path key={x} d={`M${x} ${61 + (x === 60 ? 1.6 : x === 56 || x === 64 ? 1.3 : 0.7)} l0 2.4`} stroke={OUTLINE} strokeWidth={0.8} />
        ))}
      </G>
      {celebrating && <Path d="M48 58 Q60 63 72 58 L72 61 Q60 67 48 61 Z" fill={SOCKET} />}

      {/* czaszka: mózgoczaszka + kości policzkowe + szczęka */}
      <Path
        d="M60 6 C79 6 90 18 90 33 C90 40 87 45 84 47.5 C83 51 81 53 78 54 C76 57.5 72 59 68 59 L52 59 C48 59 44 57.5 42 54 C39 53 37 51 36 47.5 C33 45 30 40 30 33 C30 18 41 6 60 6 Z"
        fill={BONE}
        stroke={OUTLINE}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* szew wieńcowy i blask */}
      <Path d="M43 13 C50 17 55 16 60 18 C65 16 70 17 77 13" stroke={BONE_SHADE} strokeWidth={1.2} fill="none" />
      <Path d="M38 22 Q43 12 53 9.5" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      {/* skronie */}
      <Path d="M33.5 38 Q36 30 36 24" stroke={BONE_SHADE} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <Path d="M86.5 38 Q84 30 84 24" stroke={BONE_SHADE} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      {/* łuki jarzmowe */}
      <Path d="M36.5 47 Q40 49.5 44 48" stroke={OUTLINE} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Path d="M83.5 47 Q80 49.5 76 48" stroke={OUTLINE} strokeWidth={1.1} fill="none" strokeLinecap="round" />

      {/* rumieńce na kościach policzkowych */}
      <Ellipse cx={40} cy={47} rx={4.5} ry={2.4} fill={BLUSH} opacity={0.45} />
      <Ellipse cx={80} cy={47} rx={4.5} ry={2.4} fill={BLUSH} opacity={0.45} />

      {/* oczodoły */}
      <Orbit cx={48.5} cy={36} mood={mood} />
      <Orbit cx={71.5} cy={36} mood={mood} />

      {/* łuki brwiowe – mimika */}
      {mood === 'concerned' && (
        <>
          <Path d="M41 26.5 Q48 23.5 56 26" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d="M64 25 Q72 22 79 25.5" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" fill="none" />
        </>
      )}
      {mood === 'worried' && (
        <>
          <Path d="M41.5 28.5 L55.5 24.5" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
          <Path d="M64.5 24.5 L78.5 28.5" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
        </>
      )}

      {/* otwór gruszkowaty (nos) */}
      <Path
        d="M60 42 C57.5 44.5 56.3 48 57 50.5 C58 51.6 59.3 51 60 50 C60.7 51 62 51.6 63 50.5 C63.7 48 62.5 44.5 60 42 Z"
        fill={SOCKET}
      />

      {/* górne zęby – linia uśmiechu zależna od nastroju */}
      {mood === 'happy' || celebrating ? (
        <Path d="M47.5 55 Q60 60.5 72.5 55 L72.5 57.8 Q60 63.5 47.5 57.8 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1} />
      ) : mood === 'concerned' ? (
        <Path d="M47.5 56.5 Q54 54.8 60 56.5 Q66 58.2 72.5 56.5 L72.5 59 Q66 60.7 60 59 Q54 57.3 47.5 59 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1} />
      ) : (
        <Path d="M47.5 57.5 Q60 53.8 72.5 57.5 L72.5 60 Q60 56.3 47.5 60 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={1} />
      )}
      {[51.5, 55.5, 60, 64.5, 68.5].map((x) => (
        <Path
          key={x}
          d={
            mood === 'happy' || celebrating
              ? `M${x} ${55 + (x === 60 ? 2.6 : x === 55.5 || x === 64.5 ? 2.1 : 1.1)} l0 2.6`
              : mood === 'worried'
                ? `M${x} ${57.5 - (x === 60 ? 1.8 : x === 55.5 || x === 64.5 ? 1.4 : 0.6)} l0 2.4`
                : `M${x} ${56.4 + (x < 60 ? -0.6 : 0.6)} l0 2.5`
          }
          stroke={OUTLINE}
          strokeWidth={0.8}
        />
      ))}

      {mood === 'worried' && (
        <Path d="M90 20 Q85.5 28 90 31.5 Q94.5 28 90 20 Z" fill={SWEAT} stroke={OUTLINE} strokeWidth={1.2} />
      )}
    </Svg>
  );
}
