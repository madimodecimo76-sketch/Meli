import React from 'react';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from '../personajes/Modelos';
import LARGO from './tiempos/largo.json';
import C5 from './tiempos/corto_n5.json';
import C4 from './tiempos/corto_n4.json';
import C3 from './tiempos/corto_n3.json';
import C2 from './tiempos/corto_n2.json';
import C1 from './tiempos/corto_n1.json';
import ANCLAS from '../top5_anclas.json';

// Top 5 regalos para tu novio esta Navidad · narra Laika (voz Dora de Kokoro), Argos hace de cada tipo de novio
export const TOP5_FPS = 30;
type Tiempos = { total: number; escenas: { id: string; ini: number; voz: number; fin: number }[]; lineas: { escena: string; texto: string; ini: number; fin: number }[] };
export const TOP5_FRAMES = Math.ceil((LARGO.total + 0.4) * TOP5_FPS);
export const CORTOS: Record<string, Tiempos> = { n5: C5, n4: C4, n3: C3, n2: C2, n1: C1 };
export const framesCorto = (k: string) => Math.ceil((CORTOS[k].total + 0.3) * TOP5_FPS);
const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const pop = (lt: number, d = 0.3) => interpolate(lt, [0, d], [0.4, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });

type Acc = 'santa' | 'corbata' | 'traje' | 'audifonos' | 'lentes';
type Fx = 'lagrimas' | 'signos' | 'corazones' | 'estrellas' | 'sudor' | 'zzz' | 'viaje' | 'objetos';
type Beat =
  | { t: 'titulo'; texto: string; sub?: string; laika?: string }
  | { t: 'laika'; src: string; tag?: string; prop?: string }
  | { t: 'argos'; src: string; acc?: Acc[]; fx?: Fx; prop?: 'cel1' | 'cel0' | 'cel100' | 'regalo' | 'sofa' | 'reloj' | 'cuenta'; globo?: string; tag?: string; zoom?: boolean; laika?: string }
  | { t: 'foto'; img: string; chips?: string[]; badge?: string; oscuro?: boolean }
  | { t: 'precio'; precio: string; desc: string; antes?: string; extra?: string; img: string }
  | { t: 'chat'; msgs: string[] }
  | { t: 'desfile' }
  | { t: 'duo'; texto?: string; argos?: string; laika?: string; baile?: boolean; prop?: string }
  | { t: 'tambores' };

// Un "beat" visual por cada línea de la narración (mismo orden que el guion)
export const BEATS: Record<string, Beat[]> = {
  intro: [
    { t: 'titulo', texto: 'TOP 5', sub: 'regalos para tu novio esta Navidad 🎄', laika: 'laika-perfil/pensando' },
    { t: 'laika', src: 'laika-perfil/celebra' },
    { t: 'argos', src: 'argos-hoja/triste', prop: 'regalo', fx: 'signos', acc: ['santa'] },
    { t: 'laika', src: 'laika-perfil/saluda', tag: 'Laika 🎀' },
    { t: 'desfile' },
    { t: 'laika', src: 'laika-perfil/saluda', tag: '👇 Links en la descripción' },
    { t: 'laika', src: 'laika-perfil/celebra', tag: '¡Empezamos! 🎁' },
  ],
  n5: [
    { t: 'argos', src: 'argos-hoja/triste', prop: 'cel1', tag: 'Novio sin pila 🪫' },
    { t: 'chat', msgs: ['Amor, ¿ya llegaste?', '¿Hola? 👀', '¿¿Sigues vivo??', '😤😤😤'] },
    { t: 'argos', src: 'argos-hoja/sorprendido', prop: 'cel0', globo: '¡Se me murió la pila!' },
    { t: 'argos', src: 'modelos/argos/llorando-cara', zoom: true, fx: 'lagrimas' },
    { t: 'foto', img: 'pila_f2', badge: '10,000 mAh' },
    { t: 'foto', img: 'pila_f2', chips: ['Tipo C', 'iPhone', 'Micro USB', 'USB'] },
    { t: 'argos', src: 'argos-hoja/feliz', fx: 'estrellas', globo: '¡Adiós, cables!' },
    { t: 'foto', img: 'pila_f4', chips: ['Pantalla de carga', 'Lamparita 💡'] },
    { t: 'foto', img: 'pila_f6', oscuro: true, chips: ['¡Se fue la luz!'] },
    { t: 'foto', img: 'pila_f6', badge: '⭐ Más vendido · +100 mil' },
    { t: 'precio', precio: '$183', antes: '$248', desc: '-26%', img: 'pila_f2' },
    { t: 'argos', src: 'argos-perfil/celebra', prop: 'cel100', fx: 'corazones' },
  ],
  n4: [
    { t: 'argos', src: 'argos-hoja/de-pie', acc: ['traje', 'corbata'], tag: 'Novio oficinista 💼' },
    { t: 'argos', src: 'argos-hoja/sorprendido', acc: ['traje', 'corbata'], fx: 'objetos', globo: '¿Dónde dejé mis llaves?' },
    { t: 'argos', src: 'argos-hoja/enojado', acc: ['traje', 'corbata'], fx: 'signos' },
    { t: 'foto', img: 'organizador_f1' },
    { t: 'foto', img: 'organizador_f1', chips: ['📱 Celular', '⌚ Reloj', '👓 Lentes', '🔑 Llaves', '👛 Cartera'] },
    { t: 'foto', img: 'organizador_f1', badge: '✓ Todo en un solo lugar' },
    { t: 'argos', src: 'argos-hoja/feliz', acc: ['traje', 'corbata'], fx: 'estrellas', globo: '¿Dónde lo compraste? 😮' },
    { t: 'foto', img: 'organizador_f1', badge: 'Escritorio o buró ✨' },
    { t: 'foto', img: 'organizador_f5', chips: ['25 cm', 'Madera resistente'] },
    { t: 'precio', precio: '$185', desc: '-48%', img: 'organizador_f1' },
    { t: 'argos', src: 'argos-perfil/saluda', acc: ['traje', 'corbata'], prop: 'reloj', globo: '¡Llegué a tiempo!' },
  ],
  n3: [
    { t: 'argos', src: 'modelos/argos/triste', acc: ['corbata'], fx: 'sudor', tag: 'Novio cansado 😮‍💨' },
    { t: 'argos', src: 'argos-hoja/acostado', prop: 'sofa', globo: '¡Ya no siento los pies!' },
    { t: 'laika', src: 'laika-perfil/pensando', tag: '¿Te suena? 🤔' },
    { t: 'foto', img: 'masajeador_f1' },
    { t: 'argos', src: 'argos-perfil/enamorado', fx: 'corazones', globo: 'Aaaah… 😌' },
    { t: 'foto', img: 'masajeador_f3', chips: ['Shiatsu', 'Calor 38–42 °C 🔥'] },
    { t: 'foto', img: 'masajeador_f1', chips: ['3 niveles', 'Se apaga a los 15 min'] },
    { t: 'foto', img: 'masajeador_f6', chips: ['Pies', 'Piernas', 'Brazos'] },
    { t: 'precio', precio: '$568', desc: '-41%', img: 'masajeador_f1' },
    { t: 'duo', argos: 'argos-hoja/sorprendido', laika: 'laika-perfil/acostada-lado', texto: '¡Me toca! 💅' },
  ],
  n2: [
    { t: 'argos', src: 'argos-hoja/feliz', acc: ['lentes'], tag: 'Novio nostálgico 📼' },
    { t: 'argos', src: 'argos-hoja/sorprendido', fx: 'viaje', globo: '¡1985!' },
    { t: 'foto', img: 'lego_f2' },
    { t: 'foto', img: 'lego_f3', chips: ['357 piezas'] },
    { t: 'foto', img: 'lego_f5', badge: 'Con todos sus detallitos' },
    { t: 'foto', img: 'lego_f7', chips: ['2 minifiguras', '2 versiones'] },
    { t: 'duo', argos: 'argos-perfil/sentado', laika: 'laika-perfil/sentada', texto: '🍿 Tarde de películas', prop: '🧱' },
    { t: 'precio', precio: '$490', desc: '-27%', extra: '🚚 Llega gratis mañana', img: 'lego_f2' },
    { t: 'argos', src: 'argos-perfil/correr1', fx: 'viaje', globo: '¡Ahorita regreso!' },
  ],
  n1: [
    { t: 'tambores' },
    { t: 'argos', src: 'argos-hoja/enojado', acc: ['audifonos'], tag: 'Novio gamer 🎮' },
    { t: 'argos', src: 'argos-hoja/sorprendido', acc: ['audifonos'], prop: 'cuenta' },
    { t: 'foto', img: 'play_f2' },
    { t: 'foto', img: 'play_f2', chips: ['Vibración', 'Touchpad', 'Bocina', 'Batería recargable'] },
    { t: 'foto', img: 'play_f3', chips: ['Bluetooth', 'Súper cómodo'] },
    { t: 'foto', img: 'play_f1', badge: 'Blanco, como la consola' },
    { t: 'argos', src: 'argos-hoja/feliz', acc: ['audifonos'], fx: 'estrellas', globo: '¡Listo desde el minuto uno!' },
    { t: 'argos', src: 'argos-perfil/celebra', acc: ['audifonos'], globo: '¡Tengo mi propio control!' },
    { t: 'precio', precio: '$1,234', desc: '-17%', img: 'play_f2' },
    { t: 'laika', src: 'laika-perfil/pensando', tag: '⏰ ¡Con horario!' },
  ],
  cierre: [
    { t: 'duo', argos: 'argos-perfil/saluda', laika: 'laika-perfil/saluda', texto: 'Top 5 🎁' },
    { t: 'laika', src: 'laika-perfil/pensando', tag: '¿Cuál le regalarás? 🎁' },
    { t: 'duo', argos: 'argos-perfil/sentado', laika: 'laika-perfil/sentada', texto: '👇 Links de compra en la descripción' },
    { t: 'laika', src: 'laika-perfil/saluda', tag: '💬 Comenta qué otro regalo se te ocurre' },
    { t: 'duo', argos: 'argos-hoja/feliz', laika: 'laika-perfil/celebra', texto: '📲 Envíaselo a tu amiga' },
    { t: 'duo', baile: true, texto: '¡Feliz Navidad! 🎄' },
  ],
};

const CARTAS: Record<string, { n: string; titulo: string; color: string; fondo: [string, string] }> = {
  n5: { n: '5', titulo: 'Para el novio sin pila 🔋', color: '#2fb36b', fondo: ['#103b2a', '#1f6b4a'] },
  n4: { n: '4', titulo: 'Para el novio oficinista 💼', color: '#3d7bd9', fondo: ['#13244a', '#2a4c8a'] },
  n3: { n: '3', titulo: 'Para el novio cansado 🦶', color: '#e0559a', fondo: ['#3d1230', '#7a2a5c'] },
  n2: { n: '2', titulo: 'Para el novio nostálgico 📼', color: '#f39a1e', fondo: ['#3a2108', '#7a4a12'] },
  n1: { n: '1', titulo: 'Para el novio gamer 🎮', color: '#e8132b', fondo: ['#2a0a10', '#6b1020'] },
};
const FONDOS: Record<string, [string, string]> = {
  intro: ['#7a1424', '#c4283c'], n5: ['#e9fbf1', '#bdebd2'], n4: ['#eaf1ff', '#bfd3f6'], n3: ['#ffeef6', '#f6c3dc'],
  n2: ['#fff4e3', '#f6d7a6'], n1: ['#ffeef0', '#f6c0c6'], cierre: ['#7a1424', '#c4283c'],
};

/* ---------------- Accesorios dibujados sobre las poses ---------------- */
export const Personaje: React.FC<{ src: string; x: number; y: number; h: number; acc?: Acc[]; rot?: number; sx?: number; sy?: number; flip?: boolean }> = ({ src, x, y, h, acc = [], rot = 0, sx = 1, sy = 1, flip }) => {
  const an = (ANCLAS as Record<string, { cy: number; cx0: number; cx1: number; ar: number }>)[src];
  const ar = an?.ar ?? 0.8;
  const w = h * ar;
  const cx = an ? ((an.cx0 + an.cx1) / 2) * 100 : 50;
  const cy = an ? an.cy * 100 : 60;
  const cw = an ? (an.cx1 - an.cx0) * 100 : 50;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h, transform: `scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: '50% 100%' }}>
      <Img src={staticFile(`${src}.png`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        {acc.includes('traje') && (
          <g stroke={LINE} strokeWidth={0.9} strokeLinejoin="round">
            <path d={`M${cx - cw * 0.55} ${cy} L${cx - cw * 0.08} ${cy + 3} L${cx - cw * 0.05} ${cy + 22} L${cx - cw * 0.62} ${cy + 24} Q${cx - cw * 0.75} ${cy + 10} ${cx - cw * 0.55} ${cy} Z`} fill="#2b3f6b" />
            <path d={`M${cx + cw * 0.55} ${cy} L${cx + cw * 0.08} ${cy + 3} L${cx + cw * 0.05} ${cy + 22} L${cx + cw * 0.62} ${cy + 24} Q${cx + cw * 0.75} ${cy + 10} ${cx + cw * 0.55} ${cy} Z`} fill="#2b3f6b" />
            <path d={`M${cx - cw * 0.08} ${cy + 3} L${cx - cw * 0.3} ${cy + 1} L${cx - cw * 0.12} ${cy + 12} Z`} fill="#fff" />
            <path d={`M${cx + cw * 0.08} ${cy + 3} L${cx + cw * 0.3} ${cy + 1} L${cx + cw * 0.12} ${cy + 12} Z`} fill="#fff" />
          </g>
        )}
        {acc.includes('corbata') && (
          <g stroke={LINE} strokeWidth={0.8} strokeLinejoin="round">
            <path d={`M${cx - 3} ${cy + 0.5} L${cx + 3} ${cy + 0.5} L${cx + 1.8} ${cy + 3.5} L${cx - 1.8} ${cy + 3.5} Z`} fill="#c8102e" />
            <path d={`M${cx - 1.8} ${cy + 3.5} L${cx + 1.8} ${cy + 3.5} L${cx + 3.6} ${cy + 18} L${cx} ${cy + 22} L${cx - 3.6} ${cy + 18} Z`} fill="#e8132b" />
          </g>
        )}
        {acc.includes('santa') && (
          <g stroke={LINE} strokeWidth={0.9} transform={`rotate(-14 ${cx} 4)`}>
            <path d={`M${cx - 22} 8 Q${cx} -26 ${cx + 26} -14 Q${cx + 14} -6 ${cx + 20} 8 Z`} fill="#e8132b" />
            <rect x={cx - 25} y={3} width={50} height={9} rx={4.5} fill="#fff" />
            <circle cx={cx + 27} cy={-14} r={5} fill="#fff" />
          </g>
        )}
        {acc.includes('audifonos') && (
          <g stroke={LINE} strokeWidth={1}>
            <path d={`M${cx - cw * 0.78} 26 Q${cx} -16 ${cx + cw * 0.78} 26`} fill="none" stroke="#222" strokeWidth={4} />
            <rect x={cx - cw * 0.9} y={20} width={9} height={15} rx={4} fill="#3a3a3a" />
            <rect x={cx + cw * 0.9 - 9} y={20} width={9} height={15} rx={4} fill="#3a3a3a" />
            <rect x={cx - cw * 0.9 + 1.5} y={23} width={3} height={9} rx={1.5} fill="#33e1ff" stroke="none" />
            <rect x={cx + cw * 0.9 - 4.5} y={23} width={3} height={9} rx={1.5} fill="#33e1ff" stroke="none" />
          </g>
        )}
        {acc.includes('lentes') && (
          <g stroke="#111" strokeWidth={1.4} fill="rgba(20,20,30,0.85)">
            <rect x={cx - cw * 0.5} y={cy * 0.5} width={cw * 0.42} height={10} rx={3} />
            <rect x={cx + cw * 0.08} y={cy * 0.5} width={cw * 0.42} height={10} rx={3} />
            <path d={`M${cx - cw * 0.08} ${cy * 0.5 + 3} L${cx + cw * 0.08} ${cy * 0.5 + 3}`} fill="none" />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ---------------- Utilería ---------------- */
const Nieve: React.FC<{ t: number; n?: number; op?: number }> = ({ t, n = 26, op = 0.8 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 9301 + 49297) % 233280) / 233280;
      const y = ((t * (50 + (i % 6) * 18) + i * 150) % 2000) - 40;
      return <div key={i} style={{ position: 'absolute', left: `calc(${x * 100}% + ${Math.sin(t * 2 + i) * 14}px)`, top: y, width: 8 + (i % 4) * 4, height: 8 + (i % 4) * 4, borderRadius: '50%', background: '#fff', opacity: op }} />;
    })}
  </>
);
const Luces: React.FC<{ t: number }> = ({ t }) => (
  <svg width={1080} height={120} style={{ position: 'absolute', left: 0, top: 0 }}>
    <path d="M0 30 Q135 90 270 30 T540 30 T810 30 T1080 30" stroke="#2d5a27" strokeWidth={5} fill="none" />
    {Array.from({ length: 16 }, (_, i) => {
      const x = 34 + i * 67;
      const y = 30 + Math.abs(Math.sin((x / 270) * Math.PI)) * 40 + 12;
      const on = (Math.floor(t * 3) + i) % 3 !== 0;
      const c = ['#ff3b3b', '#ffd23b', '#3bff7a', '#3bc8ff'][i % 4];
      return <ellipse key={i} cx={x} cy={y} rx={11} ry={16} fill={c} opacity={on ? 1 : 0.35} stroke={LINE} strokeWidth={3} />;
    })}
  </svg>
);

const Celular: React.FC<{ pct: number; x: number; y: number; s?: number; rot?: number; cuenta?: boolean; t: number }> = ({ pct, x, y, s = 1, rot = 0, cuenta, t }) => {
  const col = pct <= 1 ? '#e8132b' : pct >= 100 ? '#2fb36b' : '#f3b51e';
  const seg = Math.max(0, 87 * 86400 + 12 * 3600 + 4 * 60 + 33 - Math.floor(t));
  const dd = Math.floor(seg / 86400), hh = Math.floor((seg % 86400) / 3600), mm = Math.floor((seg % 3600) / 60), ss = seg % 60;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 300 * s, height: 560 * s, background: '#16161c', borderRadius: 44 * s, border: `${7 * s}px solid ${LINE}`, transform: `rotate(${rot}deg)`, padding: 12 * s, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 32 * s, background: pct === 0 ? '#050505' : cuenta ? 'linear-gradient(180deg,#2b0a3d,#a8125a)' : '#f6f7fb', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900 }}>
        {pct > 0 && !cuenta && (
          <>
            <div style={{ width: 150 * s, height: 70 * s, border: `${7 * s}px solid #333`, borderRadius: 12 * s, position: 'relative', padding: 5 * s, boxSizing: 'border-box' }}>
              <div style={{ width: `${Math.max(6, pct)}%`, height: '100%', background: col, borderRadius: 4 * s, opacity: pct <= 1 ? 0.5 + 0.5 * Math.sin(t * 12) : 1 }} />
              <div style={{ position: 'absolute', right: -18 * s, top: 18 * s, width: 10 * s, height: 22 * s, background: '#333', borderRadius: 3 * s }} />
            </div>
            <div style={{ fontSize: 64 * s, color: col, marginTop: 20 * s }}>{pct}%</div>
          </>
        )}
        {cuenta && (
          <div style={{ color: '#fff', textAlign: 'center' }}>
            <div style={{ fontSize: 34 * s }}>GTA 6 en:</div>
            <div style={{ fontSize: 70 * s, color: '#ffd23b' }}>{dd} días</div>
            <div style={{ fontSize: 44 * s }}>{String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
          </div>
        )}
      </div>
    </div>
  );
};

const Globo: React.FC<{ texto: string; lt: number; x?: number; y?: number }> = ({ texto, lt, x = 540, y = 640 }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `translateX(-50%) scale(${pop(lt - 0.15)})`, background: '#fff', border: `7px solid ${LINE}`, borderRadius: 40, padding: '18px 34px', fontFamily: FONT, fontWeight: 900, fontSize: 54, color: LINE, whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,0.12)' }}>
    {texto}
    <div style={{ position: 'absolute', left: '45%', bottom: -34, width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderTop: `34px solid ${LINE}` }} />
  </div>
);
const Etiqueta: React.FC<{ texto: string; lt: number; y?: number; color?: string; izq?: number }> = ({ texto, lt, y = 1530, color = '#FFD400', izq = 0 }) => (
  <div style={{ position: 'absolute', left: izq, right: 0, top: y, display: 'flex', justifyContent: 'center', transform: `scale(${pop(lt - 0.1)}) rotate(-3deg)` }}>
    <div style={{ background: color, color: LINE, fontFamily: FONT, fontWeight: 900, fontSize: texto.length > 24 ? 50 : 60, padding: '16px 40px', borderRadius: texto.length > 24 ? 40 : 999, border: `7px solid ${LINE}`, maxWidth: 900, textAlign: 'center', lineHeight: 1.12 }}>{texto}</div>
  </div>
);

const Efecto: React.FC<{ fx: Fx; t: number; lt: number }> = ({ fx, t, lt }) => {
  const sim: Record<Fx, string[]> = {
    lagrimas: ['💧', '💧'], signos: ['❓', '❗', '❓'], corazones: ['💗', '💖', '💗'], estrellas: ['✨', '⭐', '✨'], sudor: ['💦', '😮‍💨'], zzz: ['💤'], viaje: ['⚡', '🔥', '⚡'], objetos: ['🔑', '👛', '⌚', '👓'],
  };
  const s = sim[fx];
  return (
    <>
      {fx === 'viaje' && <AbsoluteFill style={{ background: '#fff', opacity: interpolate(lt % 1.2, [0, 0.08, 0.3], [0, 0.7, 0], clamp) }} />}
      {Array.from({ length: 8 }, (_, i) => {
        const p = ((t * 0.8 + i * 0.37) % 1.6) / 1.6;
        const ang = (i / 8) * Math.PI * 2;
        const r = 260 + p * 160;
        return (
          <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(ang) * r - 40, top: 1050 + Math.sin(ang) * r * 0.8 - 40 - p * 80, fontSize: 80, opacity: Math.min(1, lt * 3) * (1 - p), transform: `rotate(${Math.sin(t * 3 + i) * 20}deg)` }}>
            {s[i % s.length]}
          </div>
        );
      })}
    </>
  );
};

/* ---------------- Escenario de cada línea ---------------- */
const Escenario: React.FC<{ b: Beat; t: number; lt: number; esc: string }> = ({ b, t, lt, esc }) => {
  const resp = 1 + Math.sin(t * 3) * 0.012;
  const ent = interpolate(lt, [0, 0.12, 0.28, 0.4], [0.75, 1.08, 0.96, 1], clamp);
  const sx = 1 / Math.sqrt(ent);
  if (b.t === 'titulo')
    return (
      <>
        <div style={{ position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 260, color: '#FFD400', WebkitTextStroke: `20px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${pop(lt)}) rotate(-4deg)` }}>{b.texto}</div>
        <div style={{ position: 'absolute', top: 760, left: 80, right: 80, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#fff', WebkitTextStroke: `12px ${LINE}`, paintOrder: 'stroke fill', lineHeight: 1.1, transform: `scale(${pop(lt - 0.25)})` }}>{b.sub}</div>
        {b.laika && <Spr src={b.laika} x={540} y={1650} h={640 * ent} sx={sx} rot={Math.sin(t * 4) * 3} />}
      </>
    );
  if (b.t === 'laika')
    return (
      <>
        <Spr src={b.src} x={540} y={1600} h={860 * ent} sx={sx} sy={resp} rot={Math.sin(t * 4) * 2} />
        {b.tag && <Etiqueta texto={b.tag} lt={lt} y={1620} />}
      </>
    );
  if (b.t === 'argos') {
    const h = b.zoom ? interpolate(lt, [0, 2], [900, 1000], clamp) : b.src.includes('acostado') ? 520 : 820;
    const y = b.zoom ? 1500 : b.src.includes('acostado') ? 1370 : 1600;
    const corre = b.src.includes('correr');
    const xr = corre ? interpolate(lt, [0, 3.2], [-300, 1400], clamp) : 540;
    return (
      <>
        {b.prop === 'sofa' && (
          <div style={{ position: 'absolute', left: 90, top: 1150, width: 900, height: 420 }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 900, height: 260, background: '#c0607a', borderRadius: '60px 60px 20px 20px', border: `8px solid ${LINE}` }} />
            <div style={{ position: 'absolute', left: 40, top: 200, width: 820, height: 170, background: '#d9788f', borderRadius: 30, border: `8px solid ${LINE}` }} />
          </div>
        )}
        {b.fx && <Efecto fx={b.fx} t={t} lt={lt} />}
        <Personaje src={b.src} x={xr} y={y} h={h * (corre ? 0.6 : 1)} acc={b.acc} sx={corre ? 1 : sx} sy={(corre ? 1 : ent) * resp} rot={corre ? 0 : Math.sin(t * 5) * 2} flip={corre} />
        {b.prop === 'cel1' && <Celular pct={1} x={640} y={900} s={0.9} rot={10} t={t} />}
        {b.prop === 'cel0' && <Celular pct={0} x={650} y={920} s={0.85} rot={14} t={t} />}
        {b.prop === 'cel100' && <Celular pct={100} x={680} y={880} s={0.8} rot={12} t={t} />}
        {b.prop === 'cuenta' && <Celular pct={50} cuenta x={620} y={860} s={1} rot={8} t={lt * 1} />}
        {b.prop === 'regalo' && (
          <div style={{ position: 'absolute', left: 640, top: 1120, fontSize: 230, transform: `rotate(${Math.sin(t * 6) * 8}deg)` }}>🧦</div>
        )}
        {b.prop === 'reloj' && <div style={{ position: 'absolute', left: 700, top: 820, fontSize: 200, transform: `rotate(${Math.sin(t * 8) * 10}deg)` }}>⏰</div>}
        {b.globo && <Globo texto={b.globo} lt={lt} y={b.zoom ? 560 : 640} />}
        {b.tag && <Etiqueta texto={b.tag} lt={lt} y={1650} izq={300} />}
      </>
    );
  }
  if (b.t === 'foto') {
    const z = interpolate(lt, [0, 4], [1, 1.07], clamp);
    return (
      <>
        <div style={{ position: 'absolute', left: 90, top: 560, width: 900, height: 940, background: '#fff', borderRadius: 50, border: `10px solid ${LINE}`, overflow: 'hidden', transform: `scale(${pop(lt, 0.35)}) rotate(${Math.sin(t * 0.8) * 1.5 - 1}deg)`, boxShadow: '0 24px 0 rgba(0,0,0,0.12)' }}>
          <Img src={staticFile(`top5/${b.img}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`, filter: b.oscuro ? 'brightness(0.55)' : undefined }} />
          {b.oscuro && <div style={{ position: 'absolute', left: 300, top: 380, width: 420, height: 420, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,180,0.7), transparent 70%)' }} />}
        </div>
        {b.badge && <Etiqueta texto={b.badge} lt={lt - 0.2} y={1540} izq={300} />}
        {b.chips?.map((c, i) => (
          <div key={c} style={{ position: 'absolute', left: i % 2 ? 560 : 70, top: 1120 + Math.floor(i / 2) * 130 - (b.chips!.length > 2 ? 130 : 0), transform: `scale(${pop(lt - 0.25 - i * 0.35)}) rotate(${i % 2 ? 3 : -3}deg)`, background: CARTAS[esc]?.color ?? '#3d7bd9', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: c.length > 14 ? 42 : 52, padding: '14px 28px', borderRadius: 26, border: `7px solid ${LINE}`, whiteSpace: 'nowrap' }}>
            {c}
          </div>
        ))}
      </>
    );
  }
  if (b.t === 'precio')
    return (
      <>
        <div style={{ position: 'absolute', left: 150, top: 560, width: 780, height: 700, background: '#fff', borderRadius: 50, border: `10px solid ${LINE}`, overflow: 'hidden', transform: `rotate(-3deg) scale(${pop(lt, 0.35)})` }}>
          <Img src={staticFile(`top5/${b.img}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ position: 'absolute', right: 50, top: 520, width: 240, height: 240, borderRadius: '50%', background: '#E8132B', border: '10px solid #fff', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(12deg) scale(${pop(lt - 0.4)})` }}>{b.desc}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1250, display: 'flex', justifyContent: 'center', transform: `scale(${pop(lt - 0.6)}) rotate(-2deg)` }}>
          <div style={{ background: LINE, borderRadius: 36, padding: '16px 48px', textAlign: 'center', fontFamily: FONT }}>
            {b.antes && <div style={{ fontSize: 40, fontWeight: 800, color: '#bdbdbd', textDecoration: 'line-through' }}>antes {b.antes}</div>}
            <div style={{ fontSize: 150, fontWeight: 900, color: '#FFD400', lineHeight: 1 }}>{b.precio}</div>
          </div>
        </div>
        {b.extra && <Etiqueta texto={b.extra} lt={lt - 1.2} y={1560} color="#7CF29A" izq={300} />}
      </>
    );
  if (b.t === 'chat') {
    return (
      <>
        <div style={{ position: 'absolute', left: 190, top: 540, width: 700, height: 1000, background: '#16161c', borderRadius: 70, border: `10px solid ${LINE}`, padding: 20, boxSizing: 'border-box' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 50, background: '#e9ddd2', padding: '90px 30px', boxSizing: 'border-box', fontFamily: FONT, fontWeight: 800 }}>
            <div style={{ position: 'absolute', left: 30, right: 30, top: 30, height: 80, background: '#075e54', borderRadius: '50px 50px 0 0', color: '#fff', fontSize: 36, display: 'flex', alignItems: 'center', paddingLeft: 40 }}>🐶 Argos ❤️</div>
            {b.msgs.map((m, i) => (
              <div key={i} style={{ marginLeft: 'auto', marginTop: 22, width: 'fit-content', maxWidth: 520, background: '#dcf8c6', borderRadius: 26, padding: '16px 26px', fontSize: 44, color: '#222', transform: `scale(${pop(lt - 0.2 - i * 0.55)})`, transformOrigin: 'right center' }}>
                {m} <span style={{ fontSize: 26, color: '#999' }}>✓✓</span>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }
  if (b.t === 'desfile') {
    const lista: [string, Acc[]][] = [
      ['argos-hoja/triste', []],
      ['argos-hoja/de-pie', ['traje', 'corbata']],
      ['modelos/argos/triste', ['corbata']],
      ['argos-hoja/feliz', ['lentes']],
      ['argos-hoja/enojado', ['audifonos']],
    ];
    return (
      <>
        {lista.map(([s, a], i) => (
          <div key={i} style={{ transform: `scale(${pop(lt - i * 0.25)})`, transformOrigin: `${130 + i * 205}px 1500px`, position: 'absolute', inset: 0 }}>
            <Personaje src={s} x={130 + i * 205} y={i % 2 ? 1380 : 1560} h={380} acc={a} rot={Math.sin(t * 5 + i) * 4} />
          </div>
        ))}
        <Etiqueta texto="1 regalo para cada novio" lt={lt - 1.2} y={1660} izq={300} />
      </>
    );
  }
  if (b.t === 'tambores')
    return (
      <>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontSize: 300, transform: `rotate(${Math.sin(t * 40) * 6}deg) scale(${1 + Math.abs(Math.sin(t * 20)) * 0.08})` }}>🥁</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1060, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 120, color: '#fff', WebkitTextStroke: `14px ${LINE}`, paintOrder: 'stroke fill', transform: `translateX(${Math.sin(t * 50) * 8}px)` }}>Redoble…</div>
        <Spr src="laika-perfil/celebra" x={540} y={1700} h={460} rot={Math.sin(t * 20) * 4} />
      </>
    );
  // duo
  const baile = b.t === 'duo' && b.baile;
  const beat = Math.floor(t / 0.5);
  const fb = (t % 0.5) / 0.5;
  const salto = baile ? -Math.sin(Math.PI * fb) * 40 : 0;
  const aSrc = baile ? ['argos-perfil/saluda', 'argos-perfil/celebra'][beat % 2] : b.argos!;
  const lSrc = baile ? ['laika-perfil/saluda', 'laika-perfil/celebra'][(beat + 1) % 2] : b.laika!;
  return (
    <>
      <Personaje src={aSrc} x={300} y={1600 + salto} h={aSrc.includes('sentado') ? 520 : 700} acc={baile || esc === 'cierre' ? ['santa'] : []} sy={baile ? 1 : ent * resp} sx={baile ? 1 : sx} rot={baile ? (beat % 2 ? 6 : -6) : Math.sin(t * 4) * 2} />
      <Spr src={lSrc} x={790} y={1600 + salto} h={lSrc.includes('acostada') ? 420 : lSrc.includes('sentada') ? 560 : 680} sy={baile ? 1 : ent * resp} sx={baile ? 1 : sx} rot={baile ? (beat % 2 ? 6 : -6) : -Math.sin(t * 4) * 2} />
      {b.prop && <div style={{ position: 'absolute', left: 470, top: 1420, fontSize: 140 }}>{b.prop}</div>}
      {b.texto && <Etiqueta texto={b.texto} lt={lt} y={baile ? 560 : 640} />}
    </>
  );
};

/* ---------------- Tarjeta del número ---------------- */
const Tarjeta: React.FC<{ id: string; lt: number; t: number }> = ({ id, lt, t }) => {
  const c = CARTAS[id];
  const s = interpolate(lt, [0, 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${c.fondo[1]}, ${c.fondo[0]})` }}>
      {Array.from({ length: 18 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', left: 540, top: 860, width: 1800, height: 80, background: 'rgba(255,255,255,0.06)', transformOrigin: '0 50%', transform: `rotate(${i * 20 + t * 20}deg)` }} />
      ))}
      <Nieve t={t} n={20} op={0.5} />
      <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 90, color: '#fff', WebkitTextStroke: `12px ${LINE}`, paintOrder: 'stroke fill', opacity: interpolate(lt, [0.3, 0.6], [0, 1], clamp) }}>REGALO</div>
      <div style={{ position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 620, lineHeight: 1, color: c.color, WebkitTextStroke: `30px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${s}) rotate(${(1 - s) * -90 - 4}deg)` }}>#{c.n}</div>
      <div style={{ position: 'absolute', top: 1180, left: 40, right: 40, display: 'flex', justifyContent: 'center', transform: `scale(${pop(lt - 0.7)})` }}>
        <div style={{ background: '#fff', color: LINE, fontFamily: FONT, fontWeight: 900, fontSize: 62, padding: '20px 40px', borderRadius: 999, border: `8px solid ${LINE}`, whiteSpace: 'nowrap' }}>{c.titulo}</div>
      </div>
      <Spr src="laika-perfil/celebra" x={540} y={1800} h={interpolate(lt, [0.9, 1.3], [0, 420], clamp)} rot={Math.sin(t * 8) * 5} />
    </AbsoluteFill>
  );
};

/* ---------------- Subtítulo ---------------- */
const Subtitulo: React.FC<{ texto: string; lt: number; claro: boolean }> = ({ texto, lt, claro }) => (
  <div style={{ position: 'absolute', top: 150, left: 50, right: 50, display: 'flex', justifyContent: 'center', transform: `scale(${interpolate(lt, [0, 0.15], [0.85, 1], clamp)})`, opacity: interpolate(lt, [0, 0.1], [0, 1], clamp) }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 58, lineHeight: 1.18, textAlign: 'center', color: claro ? LINE : '#fff', background: claro ? 'rgba(255,255,255,0.92)' : 'rgba(64,23,27,0.55)', padding: '18px 30px', borderRadius: 30 }}>{texto}</div>
  </div>
);

/* ---------------- Composición (9:16 o 16:9) ---------------- */
const FIN_CORTO: Beat[] = [
  { t: 'laika', src: 'laika-perfil/saluda', tag: '👇 Link de compra en la descripción' },
  { t: 'laika', src: 'laika-perfil/pensando', tag: '💬 ¿Qué otro regalo se te ocurre?' },
];
export const beatsCorto = (k: string): Record<string, Beat[]> => {
  const salto = k === 'n1' ? 1 : 0;
  return { [k]: [BEATS[k][salto], ...BEATS[k].slice(salto + 1), ...FIN_CORTO] };
};

const Video: React.FC<{ datos: Tiempos; beats: Record<string, Beat[]>; voz: string; h?: boolean }> = ({ datos, beats, voz, h }) => {
  const t = useCurrentFrame() / TOP5_FPS;
  const escenas = datos.escenas;
  let ei = 0;
  escenas.forEach((e, k) => {
    if (t >= (k === 0 ? 0 : e.ini)) ei = k;
  });
  const e = escenas[ei];
  const lineas = datos.lineas.filter((l) => l.escena === e.id);
  let li = -1;
  lineas.forEach((l, k) => {
    if (t >= l.ini - 0.05) li = k;
  });
  const enTarjeta = e.id.startsWith('n') && t < e.voz;
  const linea = li >= 0 ? lineas[li] : null;
  const ltl = linea ? t - linea.ini : t - e.ini;
  const beat = beats[e.id][Math.max(0, li)] ?? beats[e.id][0];
  const habla = linea ? t < linea.fin : false;
  const [f0, f1] = FONDOS[e.id];
  const oscuroFondo = e.id === 'intro' || e.id === 'cierre';
  const flash = interpolate(t - (ei === 0 ? 0 : e.ini), [0, 0.12], [0.6, 0], clamp);
  const golpe = interpolate(ltl, [0, 0.12, 0.35], [1.04, 1.015, 1], clamp);
  const narradora = !enTarjeta && !['laika', 'titulo', 'duo', 'tambores'].includes(beat.t);
  const poses = ['laika-perfil/frente', 'laika-perfil/saluda', 'laika-perfil/pensando', 'laika-perfil/celebra'];
  const W = h ? 1920 : 1080;
  const H = h ? 1080 : 1920;
  // en 16:9 el escenario vertical se escala y se centra (y 480–1700 queda visible)
  const sE = h ? 0.75 : 1;
  const escenario = (hijo: React.ReactNode) =>
    h ? <div style={{ position: 'absolute', left: (W - 1080 * sE) / 2, top: 150 - 480 * sE, width: 1080, height: 1920, transform: `scale(${sE})`, transformOrigin: '0 0' }}>{hijo}</div> : hijo;
  const deco = Array.from({ length: h ? 16 : 10 }, (_, k) => (
    <div key={k} style={{ position: 'absolute', left: (k * 233) % (W - 80), top: 120 + ((k * 389) % (H - 200)), fontSize: 70, opacity: 0.12 }}>{['🎁', '🎄', '⭐', '❄️'][k % 4]}</div>
  ));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      {enTarjeta ? (
        h ? (
          <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${CARTAS[e.id].fondo[1]}, ${CARTAS[e.id].fondo[0]})` }}>
            <div style={{ position: 'absolute', left: (1920 - 1080 * 0.5625) / 2, top: 0, width: 1080, height: 1920, transform: 'scale(0.5625)', transformOrigin: '0 0' }}>
              <Tarjeta id={e.id} lt={t - e.ini} t={t} />
            </div>
          </AbsoluteFill>
        ) : (
          <Tarjeta id={e.id} lt={t - e.ini} t={t} />
        )
      ) : (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${f0}, ${f1})`, transform: `scale(${golpe})` }}>
          {deco}
          <Nieve t={t} n={oscuroFondo ? 30 : 14} op={oscuroFondo ? 0.85 : 0.9} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: h ? 990 : 1600, bottom: 0, background: oscuroFondo ? '#5a0f1b' : 'rgba(0,0,0,0.06)' }} />
          {escenario(<Escenario b={beat} t={t} lt={ltl} esc={e.id} />)}
          {narradora && <Spr src={poses[Math.max(0, li) % poses.length]} x={h ? 230 : 170} y={H + 20 + (habla ? -Math.abs(Math.sin(t * 9)) * 14 : 0)} h={h ? 440 : 430} rot={habla ? Math.sin(t * 7) * 3 : 0} />}
          <div style={{ position: 'absolute', left: 0, top: 0, transform: h ? 'scale(1.78, 1)' : undefined, transformOrigin: '0 0' }}><Luces t={t} /></div>
          {linea && (h ? (
            <div style={{ position: 'absolute', top: 70, left: 260, right: 260, display: 'flex', justifyContent: 'center', opacity: interpolate(ltl, [0, 0.1], [0, 1], clamp) }}>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 46, lineHeight: 1.15, textAlign: 'center', color: oscuroFondo ? '#fff' : LINE, background: oscuroFondo ? 'rgba(64,23,27,0.55)' : 'rgba(255,255,255,0.92)', padding: '12px 28px', borderRadius: 24 }}>{linea.texto}</div>
            </div>
          ) : (
            <Subtitulo texto={linea.texto} lt={ltl} claro={!oscuroFondo} />
          ))}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: '#fff', opacity: flash, pointerEvents: 'none' }} />
      <Audio src={staticFile('top5/musica.wav')} volume={0.12} />
      <Audio src={staticFile(voz)} />
    </AbsoluteFill>
  );
};

export const Top5: React.FC = () => <Video datos={LARGO} beats={BEATS} voz="top5/voz_bella.wav" />;
export const Top5H: React.FC = () => <Video datos={LARGO} beats={BEATS} voz="top5/voz_bella.wav" h />;
export const Top5Corto: React.FC<{ k: string }> = ({ k }) => <Video datos={CORTOS[k]} beats={beatsCorto(k)} voz={`top5/cortos/voz_${k}.wav`} />;
