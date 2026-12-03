import React from 'react';
import '@fontsource/lora/700-italic.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';

// PRUEBA: Argos y Laika en vector (calcados de sus hojas oficiales), ya viejitos, en la terraza recordando cómo se conocieron.
export const VIE_FPS = 60;
export const VIE_DUR = 16.5;
const LINE = '#3a1f14';
const C = {
  naranja: '#f7a31c', naranjaO: '#e08a12', crema: '#fff3dc', blanco: '#fffaf5', caramelo: '#d98f58', carameloO: '#b8703f',
  rosa: '#ff8fb3', rosaO: '#e85a8a', rubor: '#ff8fa8', turquesa: '#4fb3a9', oro: '#f5b82e', rojo: '#d6283b', negro: '#2a1712',
};
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });
const pop = (t: number, t0: number, d = 0.3) => interpolate(t, [t0, t0 + d * 0.6, t0 + d], [0, 1.08, 1], clamp);

/* =========================== guion =========================== */
const LINEAS: { quien: 'L' | 'A'; t0: number; t1: number; texto: string }[] = [
  { quien: 'L', t0: 0.9, t1: 4.1, texto: 'Argos… ¿te acuerdas del día que nos conocimos?' },
  { quien: 'A', t0: 4.3, t1: 7.9, texto: 'Claro. Llegaste corriendo por el parque… y se me olvidó hasta mi nombre.' },
  { quien: 'L', t0: 8.1, t1: 10.6, texto: 'Y todavía me miras igual.' },
  { quien: 'A', t0: 10.8, t1: 13.4, texto: 'Porque cada día me vuelvo a enamorar de ti.' },
];
const hablando = (t: number, q: 'L' | 'A') => LINEAS.some((l) => l.quien === q && t > l.t0 + 0.25 && t < l.t1 - 0.5);
const boca = (t: number, q: 'L' | 'A') => (hablando(t, q) ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + (q === 'A' ? 1 : 0)) * Math.sin(t * 5.3)) : 0);
const parpadeo = (t: number, ms: number[]) => Math.min(1, ...ms.map((m) => interpolate(t, [m, m + 0.06, m + 0.12, m + 0.2], [1, 0, 0, 1], clamp)));

/* =========================== piezas de la cara =========================== */
type Exp = { ojos: 'abierto' | 'feliz' | 'corazon' | 'cerrado'; abre: number; mira: number; habla: number; rubor: number; pestanas?: boolean; tierna?: boolean };
const Ojo: React.FC<{ x: number; y: number; r: number; e: Exp; lado: -1 | 1 }> = ({ x, y, r, e, lado }) => {
  const t = e.ojos === 'abierto' && e.abre < 0.2 ? 'cerrado' : e.ojos;
  if (t === 'corazon')
    return <path transform={`translate(${x},${y}) scale(${r / 30})`} d="M0,26 C-34,2 -30,-24 -14,-26 C-6,-27 -1,-21 0,-15 C1,-21 6,-27 14,-26 C30,-24 34,2 0,26 Z" fill={C.rojo} stroke={LINE} strokeWidth={4} />;
  if (t === 'feliz' || t === 'cerrado') {
    const up = t === 'feliz';
    return (
      <g>
        <path d={up ? `M${x - r * 0.85},${y + r * 0.25} Q${x},${y - r * 0.75} ${x + r * 0.85},${y + r * 0.25}` : `M${x - r * 0.85},${y} Q${x},${y + r * 0.55} ${x + r * 0.85},${y}`} fill="none" stroke={LINE} strokeWidth={7} strokeLinecap="round" />
        {e.pestanas && <path d={`M${x + lado * r * 0.8},${y + (up ? 0.1 : 0) * r} L${x + lado * r * 1.15},${y - r * 0.25}`} stroke={LINE} strokeWidth={5} strokeLinecap="round" />}
      </g>
    );
  }
  const ry = r * 1.08 * Math.max(0.15, e.abre);
  const mx = e.mira * r * 0.18;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill={C.negro} />
      {e.pestanas && e.abre > 0.5 && <ellipse cx={x + mx} cy={y + r * 0.45} rx={r * 0.6} ry={r * 0.34 * e.abre} fill="#8a4a2a" />}
      {e.abre > 0.5 && (
        <>
          <ellipse cx={x + mx - r * 0.3} cy={y - r * 0.38} rx={r * 0.28} ry={r * 0.3} fill="#fff" />
          <circle cx={x + mx + r * 0.32} cy={y + r * 0.3} r={r * 0.12} fill="#fff" opacity={0.9} />
        </>
      )}
      {e.pestanas && (
        <>
          <path d={`M${x + lado * r * 0.82},${y - r * 0.62} L${x + lado * r * 1.25},${y - r * 0.95}`} stroke={LINE} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${x + lado * r * 0.98},${y - r * 0.25} L${x + lado * r * 1.4},${y - r * 0.4}`} stroke={LINE} strokeWidth={5} strokeLinecap="round" />
        </>
      )}
    </g>
  );
};
const Boca: React.FC<{ y: number; e: Exp; lengua?: boolean }> = ({ y, e, lengua }) => {
  const a = e.habla;
  return (
    <g>
      <path d={`M0,${y - 10} L0,${y + 4}`} stroke={LINE} strokeWidth={6} strokeLinecap="round" />
      {a > 0.05 ? (
        <path d={`M-26,${y + 4} Q0,${y + 4 + 34 * a} 26,${y + 4} Q0,${y + 10} -26,${y + 4} Z`} fill="#7a1f24" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
      ) : (
        <path d={`M-34,${y - 2} Q-17,${y + 18} 0,${y + 4} Q17,${y + 18} 34,${y - 2}`} fill="none" stroke={LINE} strokeWidth={6} strokeLinecap="round" />
      )}
      {lengua && a < 0.05 && <path d={`M-10,${y + 10} Q-12,${y + 32} 0,${y + 33} Q12,${y + 32} 10,${y + 10} Z`} fill="#ff7896" stroke={LINE} strokeWidth={4} />}
    </g>
  );
};
const Lentes: React.FC<{ ox: number; y: number; r: number }> = ({ ox, y, r }) => (
  <g stroke="#7a5230" strokeWidth={6} fill="rgba(225,240,255,0.22)">
    <circle cx={-ox} cy={y} r={r} />
    <circle cx={ox} cy={y} r={r} />
    <path d={`M${-ox + r},${y - 4} Q0,${y - 16} ${ox - r},${y - 4}`} fill="none" />
    <path d={`M${-ox - r * 0.5},${y - r * 0.55} L${-ox - r * 0.2},${y - r * 0.75}`} stroke="#fff" strokeWidth={5} opacity={0.7} />
    <path d={`M${ox - r * 0.5},${y - r * 0.55} L${ox - r * 0.2},${y - r * 0.75}`} stroke="#fff" strokeWidth={5} opacity={0.7} />
  </g>
);

/* =========================== ARGOS (vector, viejito) =========================== */
const Argos: React.FC<{ x: number; y: number; s: number; e: Exp; ladeo: number; oreja: number; resp: number }> = ({ x, y, s, e, ladeo, oreja, resp }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* torso con cárdigan */}
    <g transform={`translate(0,120) scale(1,${resp}) translate(0,-120)`}>
      <path d="M-140,360 C-150,210 -112,122 0,116 C112,122 150,210 140,360 Z" fill={C.naranja} stroke={LINE} strokeWidth={9} />
      <ellipse cx={0} cy={240} rx={70} ry={110} fill={C.crema} />
      <path d="M-140,360 C-150,212 -114,128 -46,120 L-34,360 Z" fill="#8b6a4c" stroke={LINE} strokeWidth={8} strokeLinejoin="round" />
      <path d="M140,360 C150,212 114,128 46,120 L34,360 Z" fill="#8b6a4c" stroke={LINE} strokeWidth={8} strokeLinejoin="round" />
      {[200, 260, 320].map((b) => <circle key={b} cx={-44} cy={b} r={8} fill="#f0d9a8" stroke={LINE} strokeWidth={3} />)}
      <path d="M-102,130 Q0,168 102,130" stroke={C.rojo} strokeWidth={22} fill="none" strokeLinecap="round" />
      <path d="M-102,130 Q0,168 102,130" stroke={LINE} strokeWidth={3} fill="none" opacity={0.5} />
      <circle cx={0} cy={162} r={17} fill={C.oro} stroke={LINE} strokeWidth={5} />
      <path d="M-6,162 L6,162" stroke={LINE} strokeWidth={4} />
    </g>
    {/* cabeza */}
    <g transform={`rotate(${ladeo},0,120)`}>
      {[-1, 1].map((sg) => (
        <g key={sg} transform={`rotate(${sg * oreja},${sg * 92},-120)`}>
          <path d={`M${sg * 135},-58 Q${sg * 162},-215 ${sg * 106},-236 Q${sg * 54},-190 ${sg * 38},-120 Z`} fill={C.naranja} stroke={LINE} strokeWidth={9} strokeLinejoin="round" />
          <path d={`M${sg * 115},-82 Q${sg * 132},-186 ${sg * 104},-202 Q${sg * 74},-165 ${sg * 64},-120 Z`} fill={C.crema} />
        </g>
      ))}
      <path d="M-162,12 C-162,-112 -92,-142 0,-142 C92,-142 162,-112 162,12 C162,108 92,138 0,138 C-92,138 -162,108 -162,12 Z" fill={C.naranja} stroke={LINE} strokeWidth={9} />
      <path d="M-154,44 C-120,4 -62,12 0,32 C62,12 120,4 154,44 C142,112 82,136 0,136 C-82,136 -142,112 -154,44 Z" fill={C.crema} />
      {/* cejas de viejito, blancas y pobladas */}
      {[-1, 1].map((sg) => <path key={sg} d={`M${sg * 30},-60 Q${sg * 55},-84 ${sg * 88},-62 Q${sg * 70},-56 ${sg * 58},-52 Q${sg * 44},-58 ${sg * 30},-60 Z`} fill="#ffffff" stroke={LINE} strokeWidth={3} />)}
      {/* pelito blanco en la frente */}
      <path d="M-18,-138 Q-8,-160 2,-140 Q10,-162 20,-138" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={-102} cy={52} rx={26} ry={15} fill={C.rubor} opacity={0.45 + e.rubor * 0.45} />
      <ellipse cx={102} cy={52} rx={26} ry={15} fill={C.rubor} opacity={0.45 + e.rubor * 0.45} />
      <Ojo x={-58} y={-4} r={24} e={e} lado={-1} />
      <Ojo x={58} y={-4} r={24} e={e} lado={1} />
      <Lentes ox={60} y={-4} r={44} />
      <ellipse cx={0} cy={36} rx={21} ry={15} fill={C.negro} />
      <ellipse cx={-6} cy={31} rx={6} ry={4} fill="#fff" opacity={0.6} />
      <Boca y={66} e={e} />
    </g>
  </g>
);

/* =========================== LAIKA (vector, viejita) =========================== */
const Laika: React.FC<{ x: number; y: number; s: number; e: Exp; ladeo: number; oreja: number; resp: number; id: string }> = ({ x, y, s, e, ladeo, oreja, resp, id }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <g transform={`translate(0,120) scale(1,${resp}) translate(0,-120)`}>
      <path d="M-132,360 C-142,212 -106,124 0,118 C106,124 142,212 132,360 Z" fill={C.blanco} stroke={LINE} strokeWidth={9} />
      <path d="M-132,360 C-142,212 -106,128 -60,122 C-80,200 -90,280 -86,360 Z" fill={C.caramelo} />
      <path d="M132,360 C142,212 106,128 60,122 C80,200 90,280 86,360 Z" fill={C.caramelo} />
      {/* chal tejido */}
      <path d="M-138,175 Q0,250 138,175 L120,300 Q0,350 -120,300 Z" fill="#c7a6e6" stroke={LINE} strokeWidth={8} strokeLinejoin="round" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-110 + i * 27.5},${300 + Math.sin(i) * 4} l-3,22`} stroke="#a684cc" strokeWidth={6} strokeLinecap="round" />)}
      <path d="M-120,200 Q0,262 120,200" stroke="#a684cc" strokeWidth={5} fill="none" strokeDasharray="10 12" />
      <path d="M-96,134 Q0,170 96,134" stroke={C.turquesa} strokeWidth={20} fill="none" strokeLinecap="round" />
      <path d="M0,160 C-20,140 -30,168 0,188 C30,168 20,140 0,160 Z" fill={C.oro} stroke={LINE} strokeWidth={5} />
    </g>
    <g transform={`rotate(${ladeo},0,120)`}>
      <defs>
        <clipPath id={`cab-${id}`}>
          <path d="M-152,10 C-152,-108 -86,-146 0,-146 C86,-146 152,-108 152,10 C152,106 88,140 0,140 C-88,140 -152,106 -152,10 Z" />
        </clipPath>
      </defs>
      <path d="M-152,10 C-152,-108 -86,-146 0,-146 C86,-146 152,-108 152,10 C152,106 88,140 0,140 C-88,140 -152,106 -152,10 Z" fill={C.blanco} />
      <g clipPath={`url(#cab-${id})`}>
        <path d="M-160,40 C-160,-120 -80,-160 -22,-160 L-14,-70 C-28,-30 -34,4 -58,32 C-100,52 -146,52 -160,40 Z" fill={C.caramelo} />
        <path d="M160,40 C160,-120 80,-160 22,-160 L14,-70 C28,-30 34,4 58,32 C100,52 146,52 160,40 Z" fill={C.caramelo} />
      </g>
      <path d="M-152,10 C-152,-108 -86,-146 0,-146 C86,-146 152,-108 152,10 C152,106 88,140 0,140 C-88,140 -152,106 -152,10 Z" fill="none" stroke={LINE} strokeWidth={9} />
      {/* orejas largas caídas */}
      {[-1, 1].map((sg) => (
        <g key={sg} transform={`rotate(${sg * oreja},${sg * 118},-92)`}>
          <path d={`M${sg * 118},-96 C${sg * 205},-92 ${sg * 222},44 ${sg * 190},128 C${sg * 172},170 ${sg * 118},160 ${sg * 112},104 C${sg * 104},40 ${sg * 98},-36 ${sg * 118},-96 Z`} fill={C.caramelo} stroke={LINE} strokeWidth={9} strokeLinejoin="round" />
          <path d={`M${sg * 138},-60 C${sg * 186},-40 ${sg * 196},50 ${sg * 176},108`} fill="none" stroke={C.carameloO} strokeWidth={10} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
      {/* moño rosa (permanente) */}
      <g transform="translate(92,-126) rotate(14)">
        <path d="M0,0 C-30,-40 -78,-24 -66,12 C-58,36 -24,24 0,0 Z" fill={C.rosa} stroke={LINE} strokeWidth={7} strokeLinejoin="round" />
        <path d="M0,0 C30,-40 78,-24 66,12 C58,36 24,24 0,0 Z" fill={C.rosa} stroke={LINE} strokeWidth={7} strokeLinejoin="round" />
        <path d="M-50,-6 C-40,-14 -24,-8 -14,-2" stroke={C.rosaO} strokeWidth={5} fill="none" />
        <circle cx={0} cy={2} r={15} fill={C.rosaO} stroke={LINE} strokeWidth={6} />
      </g>
      <ellipse cx={-96} cy={56} rx={30} ry={17} fill={C.rubor} opacity={0.55 + e.rubor * 0.4} />
      <ellipse cx={96} cy={56} rx={30} ry={17} fill={C.rubor} opacity={0.55 + e.rubor * 0.4} />
      <path d="M-82,-64 Q-58,-76 -36,-64" stroke="#f2f2f2" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M82,-64 Q58,-76 36,-64" stroke="#f2f2f2" strokeWidth={8} fill="none" strokeLinecap="round" />
      <Ojo x={-58} y={2} r={30} e={{ ...e, pestanas: true }} lado={-1} />
      <Ojo x={58} y={2} r={30} e={{ ...e, pestanas: true }} lado={1} />
      <Lentes ox={60} y={2} r={46} />
      <ellipse cx={0} cy={42} rx={19} ry={14} fill={C.negro} />
      <ellipse cx={-6} cy={37} rx={5} ry={4} fill="#fff" opacity={0.6} />
      <Boca y={70} e={e} lengua={!!e.tierna} />
    </g>
  </g>
);

/* =========================== escenario: terraza =========================== */
const Nube: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill="#fff" opacity={0.95}>
    <circle cx={0} cy={0} r={50} /><circle cx={55} cy={-20} r={60} /><circle cx={115} cy={0} r={48} /><rect x={0} y={0} width={115} height={45} />
  </g>
);
const Hojas: React.FC<{ x: number; y: number; n: number; t: number }> = ({ x, y, n, t }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const yy = y + i * 34, sw = Math.sin(t * 1.4 + i * 0.7) * 6;
      return (
        <g key={i} transform={`translate(${x + sw},${yy})`}>
          <ellipse cx={-14} cy={0} rx={18} ry={9} fill="#6fbf5e" stroke={LINE} strokeWidth={3} transform="rotate(-25)" />
          <ellipse cx={14} cy={8} rx={18} ry={9} fill="#5aac4c" stroke={LINE} strokeWidth={3} transform="rotate(25)" />
          {i % 3 === 1 && <circle cx={0} cy={4} r={7} fill="#ffb3cc" stroke={LINE} strokeWidth={2} />}
        </g>
      );
    })}
  </g>
);
const Silla: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 190} y={760} width={380} height={640} rx={46} fill="#c98a54" stroke={LINE} strokeWidth={9} />
    <rect x={x - 160} y={790} width={320} height={590} rx={30} fill="#f6efe2" />
    {Array.from({ length: 5 }, (_, i) => <rect key={i} x={x - 160 + i * 72} y={790} width={36} height={590} fill="#a9c9e8" opacity={0.7} />)}
    <rect x={x - 160} y={790} width={320} height={590} rx={30} fill="none" stroke={LINE} strokeWidth={5} />
    <rect x={x - 175} y={1500} width={28} height={150} rx={8} fill="#b8783f" stroke={LINE} strokeWidth={7} />
    <rect x={x + 147} y={1500} width={28} height={150} rx={8} fill="#b8783f" stroke={LINE} strokeWidth={7} />
  </g>
);
const Terraza: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe6ff" /><stop offset="0.7" stopColor="#fff4dc" /></linearGradient>
      <radialGradient id="sol"><stop offset="0" stopColor="#fff6c8" /><stop offset="1" stopColor="#fff6c8" stopOpacity={0} /></radialGradient>
      <pattern id="duela" width="1080" height="70" patternUnits="userSpaceOnUse"><rect width="1080" height="70" fill="#c98f5c" /><rect y="64" width="1080" height="6" fill="#a86f40" /></pattern>
    </defs>
    <rect width={1080} height={1920} fill="url(#cielo)" />
    <circle cx={880} cy={420} r={320} fill="url(#sol)" />
    <Nube x={((t * 12) % 1500) - 300} y={430} s={1} />
    <Nube x={((t * 8 + 700) % 1500) - 300} y={560} s={0.7} />
    {/* colinas y árboles lejanos */}
    <path d="M0,900 Q200,780 420,860 Q640,760 860,850 Q980,800 1080,830 L1080,1000 L0,1000 Z" fill="#a8d99a" />
    {[[90, 860, 90], [260, 840, 70], [820, 830, 100], [990, 850, 75]].map(([cx, cy, r], i) => (
      <g key={i}><rect x={cx - 10} y={cy} width={20} height={90} fill="#8a5a3a" /><circle cx={cx} cy={cy} r={r} fill="#6fbf6a" stroke={LINE} strokeWidth={5} /></g>
    ))}
    {/* barandal */}
    <rect x={0} y={960} width={1080} height={26} fill="#fff7ea" stroke={LINE} strokeWidth={6} />
    <rect x={0} y={1180} width={1080} height={22} fill="#fff7ea" stroke={LINE} strokeWidth={6} />
    {Array.from({ length: 19 }, (_, i) => <rect key={i} x={i * 60 + 10} y={986} width={22} height={194} fill="#fff7ea" stroke={LINE} strokeWidth={4} />)}
    {/* piso de duela */}
    <rect x={0} y={1200} width={1080} height={720} fill="url(#duela)" />
    <rect x={0} y={1200} width={1080} height={720} fill="rgba(255,220,170,0.15)" />
    {/* pérgola con enredadera */}
    <rect x={-20} y={250} width={1120} height={50} fill="#b8783f" stroke={LINE} strokeWidth={8} />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 210 - 20} y={210} width={40} height={110} fill="#a86a35" stroke={LINE} strokeWidth={6} />)}
    {[60, 200, 360, 520, 700, 860, 1020].map((x, i) => <Hojas key={x} x={x} y={300} n={4 + (i % 3)} t={t + i} />)}
    {/* macetas al frente */}
    {[[80, 1640], [1000, 1660]].map(([x, y], i) => (
      <g key={i}>
        {Array.from({ length: 7 }, (_, j) => <ellipse key={j} cx={x + Math.cos(j) * 60} cy={y - 120 + Math.sin(j * 2) * 30} rx={34} ry={70} transform={`rotate(${j * 26 - 78 + Math.sin(t * 1.2 + j) * 3},${x},${y - 40})`} fill={j % 2 ? '#5aac4c' : '#6fbf5e'} stroke={LINE} strokeWidth={5} />)}
        <path d={`M${x - 80},${y - 40} L${x + 80},${y - 40} L${x + 62},${y + 100} L${x - 62},${y + 100} Z`} fill="#d9774a" stroke={LINE} strokeWidth={7} />
      </g>
    ))}
  </g>
);
const Cobija: React.FC = () => (
  <g>
    <defs>
      <pattern id="cuadros" width="80" height="80" patternUnits="userSpaceOnUse">
        <rect width="80" height="80" fill="#f6dfb4" />
        <rect x="30" width="20" height="80" fill="#e7a7a0" opacity="0.7" /><rect y="30" width="80" height="20" fill="#e7a7a0" opacity="0.7" />
        <rect x="38" width="4" height="80" fill="#fff" opacity="0.8" /><rect y="38" width="80" height="4" fill="#fff" opacity="0.8" />
      </pattern>
    </defs>
    <path d="M120,1300 Q300,1262 540,1290 Q780,1262 960,1300 L990,1540 Q540,1600 90,1540 Z" fill="url(#cuadros)" stroke={LINE} strokeWidth={9} strokeLinejoin="round" />
    <path d="M320,1320 Q330,1430 300,1540" stroke="rgba(120,60,40,0.18)" strokeWidth={14} fill="none" />
    <path d="M760,1320 Q750,1430 780,1540" stroke="rgba(120,60,40,0.18)" strokeWidth={14} fill="none" />
  </g>
);
const Pata: React.FC<{ x: number; y: number; col: string; r?: number }> = ({ x, y, col, r = 38 }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill={col} stroke={LINE} strokeWidth={7} />
    {[-0.45, 0, 0.45].map((o) => <path key={o} d={`M${x + o * r},${y + r * 0.1} L${x + o * r},${y + r * 0.5}`} stroke={LINE} strokeWidth={4} strokeLinecap="round" />)}
  </g>
);
const Taza: React.FC<{ x: number; y: number; t: number; col: string }> = ({ x, y, t, col }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const p = ((t * 0.5 + i / 3) % 1);
      return <path key={i} d={`M${x - 10 + i * 10},${y - 40 - p * 90} q-14,-20 0,-40`} stroke="#ffffff" strokeWidth={7} fill="none" opacity={0.75 * (1 - p)} strokeLinecap="round" />;
    })}
    <path d={`M${x - 40},${y - 40} L${x + 40},${y - 40} L${x + 32},${y + 20} Q${x},${y + 32} ${x - 32},${y + 20} Z`} fill={col} stroke={LINE} strokeWidth={6} />
    <path d={`M${x + 38},${y - 28} q30,4 22,26 q-6,12 -26,10`} fill="none" stroke={LINE} strokeWidth={6} />
  </g>
);

/* =========================== globo de diálogo =========================== */
const Globo: React.FC<{ texto: string; x: number; y: number; w: number; cola: [number, number]; esc: number }> = ({ texto, x, y, w, cola, esc }) => {
  if (esc <= 0.01) return null;
  const palabras = texto.split(' '); const lineas: string[] = []; let l = '';
  const max = Math.floor(w / 27);
  for (const p of palabras) { if ((l + ' ' + p).trim().length > max) { lineas.push(l.trim()); l = p; } else l += ' ' + p; }
  lineas.push(l.trim());
  const h = 70 + lineas.length * 58;
  return (
    <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${esc}) translate(${-x - w / 2},${-y - h / 2})`}>
      <path d={`M${x + w * 0.4},${y + h - 6} L${cola[0]},${cola[1]} L${x + w * 0.58},${y + h - 6} Z`} fill="#fffdf5" stroke={LINE} strokeWidth={7} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.2} fill="#fffdf5" stroke={LINE} strokeWidth={7} />
      <path d={`M${x + w * 0.4 + 5},${y + h - 7} L${x + w * 0.58 - 5},${y + h - 7}`} stroke="#fffdf5" strokeWidth={10} />
      {lineas.map((ln, i) => (
        <text key={i} x={x + w / 2} y={y + 72 + i * 58} textAnchor="middle" fontFamily="Lora" fontStyle="italic" fontWeight={700} fontSize={46} fill={LINE}>{ln}</text>
      ))}
    </g>
  );
};
const Corazon: React.FC<{ x: number; y: number; s: number; op: number }> = ({ x, y, s, op }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} opacity={op} d="M0,26 C-34,2 -30,-24 -14,-26 C-6,-27 -1,-21 0,-15 C1,-21 6,-27 14,-26 C30,-24 34,2 0,26 Z" fill="#ff6f91" stroke={LINE} strokeWidth={3} />
);

/* =========================== composición =========================== */
export const Viejitos: React.FC = () => {
  const t = useCurrentFrame() / VIE_FPS;
  const recarga = k(t, [13.4, 14.2], [0, 1]); // Laika recarga la cabeza en su hombro
  const LX = 362 + recarga * 34, AX = 718;
  // Laika
  const eL: Exp = {
    ojos: t > 13.6 ? 'feliz' : 'abierto', abre: parpadeo(t, [0.5, 3.2, 6.1, 9.3, 12.2]), mira: t > 0.8 ? 1 : 0.3, habla: boca(t, 'L'),
    rubor: k(t, [8.0, 8.6, 11.0, 11.6], [0.2, 0.8, 0.8, 1]), tierna: t > 11.2 && !hablando(t, 'L'),
  };
  const ladeoL = k(t, [0, 0.9, 1.4, 4.0, 4.6, 8.0, 8.4, 10.6, 11.0, 13.4, 14.2], [0, 0, 6, 6, 3, 3, 8, 8, 5, 5, 14]) + Math.sin(t * 1.7) * 1.2;
  // Argos
  const eA: Exp = {
    ojos: t > 11.0 && t < 13.4 ? 'corazon' : t > 13.7 ? 'feliz' : 'abierto', abre: parpadeo(t, [1.9, 5.4, 8.7, 10.3]), mira: t > 2.0 ? -1 : 0, habla: boca(t, 'A'),
    rubor: k(t, [4.6, 5.2, 10.8, 11.4], [0.2, 0.7, 0.7, 1]),
  };
  const ladeoA = k(t, [0, 2.0, 2.5, 4.3, 4.8, 7.9, 8.2, 10.8, 11.2, 13.4, 14.2], [0, 0, -4, -4, -7, -7, -3, -3, -8, -8, -10]) + Math.sin(t * 1.5 + 1) * 1.2;
  const orejaL = Math.sin(t * 1.9) * 2.5 + (ladeoL - k(t - 0.15, [0, 0.9, 1.4, 4.0, 4.6, 8.0, 8.4, 10.6, 11.0, 13.4, 14.2], [0, 0, 6, 6, 3, 3, 8, 8, 5, 5, 14])) * -1.2;
  const orejaA = Math.sin(t * 2.3) * 1.5;
  const respL = 1 + Math.sin(t * 2.4) * 0.012, respA = 1 + Math.sin(t * 2.2 + 1) * 0.012;
  // patitas: la de Argos se acerca a la de Laika en su frase
  const pA = k(t, [11.2, 12.0], [0, 1]);
  // cámara: se acerca poco a poco y al final encuadra a los dos
  const z = k(t, [0, 10.8, 13.4, 16.5], [1.14, 1.2, 1.32, 1.36]);
  const fy = k(t, [0, 10.8, 13.4], [1180, 1150, 1110]);
  const latido = (t2: number) => 1 + Math.abs(Math.sin(t2 * 4)) * 0.1;
  const flash = interpolate(t, [0, 0.4], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: '#fff4dc', overflow: 'hidden' }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={`translate(540,${960}) scale(${z}) translate(-540,${-fy})`}>
          <g transform={`translate(0,${fy - 1150})`}>
            <Terraza t={t} />
            <Silla x={362} />
            <Silla x={718} />
            <Laika x={LX} y={1000} s={0.96} e={eL} ladeo={ladeoL} oreja={orejaL} resp={respL} id="l" />
            <Argos x={AX} y={995} s={0.98} e={eA} ladeo={ladeoA} oreja={orejaA} resp={respA} />
            <Cobija />
            <Pata x={420 + pA * 40} y={1318} col={C.blanco} />
            <Pata x={660 - pA * 150} y={1318 - pA * 12} col={C.crema} />
            <rect x={380} y={1660} width={320} height={26} rx={13} fill="#a86a35" stroke={LINE} strokeWidth={7} />
            <rect x={525} y={1686} width={30} height={160} fill="#8f5a2c" stroke={LINE} strokeWidth={6} />
            <Taza x={470} y={1630} t={t} col="#ffd1dc" />
            <Taza x={610} y={1630} t={t + 0.4} col="#cfe3ff" />
            {t > 11.4 && Array.from({ length: 10 }, (_, i) => {
              const p = ((t - 11.4) * 0.35 + i / 10) % 1;
              return <Corazon key={i} x={540 + Math.sin(i * 2.3 + t) * 140 * p} y={1180 - p * 620} s={0.8 + (i % 3) * 0.35} op={(1 - p) * 0.95} />;
            })}
          </g>
        </g>
        {LINEAS.map((l, i) => {
          const esc = Math.min(pop(t, l.t0), interpolate(t, [l.t1 - 0.2, l.t1], [1, 0], clamp));
          const izq = l.quien === 'L';
          return <Globo key={i} texto={l.texto} x={izq ? 40 : 340} y={430} w={700} cola={[izq ? 330 : 750, 760]} esc={esc} />;
        })}
        {t > 13.6 && (
          <g opacity={interpolate(t, [13.6, 14.2], [0, 1], clamp)} transform={`translate(540,420) scale(${latido(t) * pop(t, 13.6, 0.5)}) translate(-540,-420)`}>
            <text x={540} y={440} textAnchor="middle" fontFamily="Lora" fontStyle="italic" fontWeight={700} fontSize={84} fill="#fff" stroke={LINE} strokeWidth={14} paintOrder="stroke">Contigo… toda la vida</text>
            <Corazon x={540} y={530} s={1.6} op={1} />
          </g>
        )}
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, transparent 60%, rgba(120,70,40,0.18) 100%)' }} />
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
      <Audio src={staticFile('viejitos/audio.wav')} />
    </AbsoluteFill>
  );
};
