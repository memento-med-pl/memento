// Kostek – statyczna ilustracja SVG (oryginalny projekt: chibi szkielecik).
// Ten plik to tylko „renderer”. Żeby podmienić na animację Rive, wystarczy
// napisać KostekRive.tsx z tymi samymi propsami (KostekRendererProps)
// i zmienić import w Kostek.tsx.

import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import type { KostekMood } from '@/lib/messages';

export type KostekRendererProps = {
  mood: KostekMood;
  size: number;
};

const BONE = '#FFF8EC';
const OUTLINE = '#3B3253';
const EYE = '#2E2640';
const BLUSH = '#FF9FB2';
const SWEAT = '#7CC4FF';

/** Kość (ręka/noga) – obrys + wypełnienie, z okrągłą „dłonią”. */
function Limb({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={OUTLINE} strokeWidth={8} strokeLinecap="round" />
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={BONE} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={x2} cy={y2} r={4.6} fill={BONE} stroke={OUTLINE} strokeWidth={2.2} />
    </G>
  );
}

function Eye({ cx, cy, closed }: { cx: number; cy: number; closed?: boolean }) {
  if (closed) {
    // szczęśliwe, zmrużone oczka ^ ^
    return (
      <Path
        d={`M${cx - 9} ${cy + 3} Q${cx} ${cy - 9} ${cx + 9} ${cy + 3}`}
        stroke={EYE}
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={10.5} ry={12.5} fill={EYE} />
      <Circle cx={cx + 3.5} cy={cy - 4.5} r={3.8} fill="#FFFFFF" />
      <Circle cx={cx - 3.8} cy={cy + 4.5} r={1.7} fill="#FFFFFF" />
    </G>
  );
}

const brow = (d: string) => (
  <Path d={d} stroke={OUTLINE} strokeWidth={3.2} strokeLinecap="round" fill="none" />
);

export function KostekSvg({ mood, size }: KostekRendererProps) {
  const celebrating = mood === 'celebrating';
  const height = size * (156 / 120);

  return (
    <Svg width={size} height={height} viewBox="0 0 120 156">
      {/* cień */}
      <Ellipse cx={60} cy={151} rx={26} ry={3.5} fill="#000000" opacity={0.08} />

      {/* konfetti przy świętowaniu */}
      {celebrating && (
        <G>
          <Rect x={8} y={22} width={6} height={10} rx={2} fill="#6D5DFC" transform="rotate(-20 11 27)" />
          <Circle cx={104} cy={18} r={3.5} fill="#FFC542" />
          <Rect x={100} y={40} width={6} height={10} rx={2} fill={BLUSH} transform="rotate(25 103 45)" />
          <Circle cx={16} cy={50} r={3} fill="#3DD68C" />
          <Rect x={94} y={4} width={5} height={8} rx={2} fill="#3DD68C" transform="rotate(15 96 8)" />
          <Circle cx={24} cy={8} r={2.6} fill="#FF7A59" />
        </G>
      )}

      {/* nogi */}
      <Limb x1={54} y1={138} x2={50} y2={146} />
      <Limb x1={66} y1={138} x2={70} y2={146} />

      {/* ręce */}
      {celebrating ? (
        <>
          <Limb x1={47} y1={117} x2={28} y2={97} />
          <Limb x1={73} y1={117} x2={92} y2={97} />
        </>
      ) : (
        <>
          <Limb x1={47} y1={117} x2={36} y2={133} />
          <Limb x1={73} y1={117} x2={84} y2={133} />
        </>
      )}

      {/* miednica */}
      <Ellipse cx={60} cy={137} rx={11} ry={5} fill={BONE} stroke={OUTLINE} strokeWidth={2.4} />
      {/* klatka piersiowa */}
      <Rect x={45} y={108} width={30} height={26} rx={11} fill={BONE} stroke={OUTLINE} strokeWidth={2.6} />
      <Line x1={60} y1={110} x2={60} y2={133} stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
      <Path d="M49 117 Q54 120 58 117" stroke={OUTLINE} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Path d="M62 117 Q66 120 71 117" stroke={OUTLINE} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Path d="M49 125 Q54 128 58 125" stroke={OUTLINE} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Path d="M62 125 Q66 128 71 125" stroke={OUTLINE} strokeWidth={1.8} fill="none" strokeLinecap="round" />

      {/* żuchwa */}
      <Rect x={42} y={86} width={36} height={22} rx={10} fill={BONE} stroke={OUTLINE} strokeWidth={2.6} />
      <Line x1={52} y1={99} x2={52} y2={105} stroke={OUTLINE} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={60} y1={100} x2={60} y2={106} stroke={OUTLINE} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={68} y1={99} x2={68} y2={105} stroke={OUTLINE} strokeWidth={1.8} strokeLinecap="round" />

      {/* czaszka */}
      <Circle cx={60} cy={56} r={42} fill={BONE} stroke={OUTLINE} strokeWidth={2.8} />
      {/* blask na czaszce */}
      <Path d="M34 32 Q42 22 54 19" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" />

      {/* rumieńce */}
      <Ellipse cx={31} cy={75} rx={7.5} ry={4.2} fill={BLUSH} opacity={0.85} />
      <Ellipse cx={89} cy={75} rx={7.5} ry={4.2} fill={BLUSH} opacity={0.85} />

      {/* oczy */}
      <Eye cx={43} cy={60} closed={celebrating} />
      <Eye cx={77} cy={60} closed={celebrating} />

      {/* brwi */}
      {mood === 'concerned' && (
        <>
          {brow('M34 43 Q42 39 51 42')}
          {brow('M69 42 Q78 39 86 43')}
        </>
      )}
      {mood === 'worried' && (
        <>
          {brow('M35 45 L50 40')}
          {brow('M70 40 L85 45')}
        </>
      )}

      {/* nos */}
      <Path d="M56.5 74 Q60 69 63.5 74 Q60 78.5 56.5 74 Z" fill={OUTLINE} />

      {/* usta */}
      {mood === 'happy' && (
        <Path d="M50 82 Q60 91 70 82" stroke={OUTLINE} strokeWidth={3.2} strokeLinecap="round" fill="none" />
      )}
      {mood === 'concerned' && (
        <Path
          d="M50 85 Q55 81 60 85 Q65 89 70 85"
          stroke={OUTLINE}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {mood === 'worried' && (
        <Path d="M51 87 Q60 80 69 87" stroke={OUTLINE} strokeWidth={3.2} strokeLinecap="round" fill="none" />
      )}
      {celebrating && (
        <G>
          <Path d="M48 80 Q60 97 72 80 Z" fill={OUTLINE} stroke={OUTLINE} strokeWidth={2} strokeLinejoin="round" />
          <Ellipse cx={60} cy={88} rx={5.5} ry={3} fill={BLUSH} />
        </G>
      )}

      {/* kropla potu, gdy zmartwiony */}
      {mood === 'worried' && (
        <Path d="M97 34 Q92 43 97 47 Q102 43 97 34 Z" fill={SWEAT} stroke={OUTLINE} strokeWidth={1.6} />
      )}
    </Svg>
  );
}
