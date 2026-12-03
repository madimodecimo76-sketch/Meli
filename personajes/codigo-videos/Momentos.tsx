import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from './Modelos';

// Tres "momentos" de pareja hechos para la animación: las 4 estaciones, el tiempo sin ti y visto desde arriba.
export const MOM_FPS = 30;
const LINE = '#3a1f14';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a: string, b: string, u: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };

type Cam = [number, number, number, number, number?][]; // t, x, y, zoom, giro
const camara = (CAM: Cam, t: number) => {
  let i = 0;
  for (let j = 0; j < CAM.length - 1; j++) if (t >= CAM[j][0]) i = j;
  const a = CAM[i], b = CAM[Math.min(i + 1, CAM.length - 1)];
  const u = b[0] === a[0] ? 0 : io(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  return { x: a[1] + (b[1] - a[1]) * u + Math.sin(t * 1.5) * 2, y: a[2] + (b[2] - a[2]) * u + Math.cos(t * 2) * 2, z: Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u), r: (a[4] ?? 0) + ((b[4] ?? 0) - (a[4] ?? 0)) * u };
};
const Mundo: React.FC<{ c: ReturnType<typeof camara>; filtro?: string; children: React.ReactNode }> = ({ c, filtro, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', filter: filtro, transform: `translate(540px, 960px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.x}px, ${-c.y}px)` }}>{children}</div>
);
const Texto: React.FC<{ a: string; b?: string; desde?: number; t: number; color?: string }> = ({ a, b, desde = 99, t, color = '#c8102e' }) => (
  <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}>
    <div style={{ background: 'rgba(255,255,255,0.95)', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 54, padding: '22px 34px', borderRadius: 26, textAlign: 'center', lineHeight: 1.2, boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}>
      {a}
      {b && t >= desde && <div style={{ color, transform: `scale(${interpolate(t, [desde, desde + 0.2, desde + 0.35], [0.6, 1.08, 1], clamp)})` }}>{b}</div>}
    </div>
  </div>
);
const Particulas: React.FC<{ t: number; e: string; n: number; op: number; vel?: number; giro?: boolean; size?: number }> = ({ t, e, n, op, vel = 120, giro = true, size = 46 }) =>
  op < 0.02 ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = ((i * 9301 + 49297) % 233280) / 233280 * 1080;
        const y = ((t * (vel + (i % 5) * 25) + i * 173) % 2000) - 60;
        return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * 1.5 + i) * 40, top: y, fontSize: size + (i % 3) * 10, opacity: op, transform: giro ? `rotate(${t * 90 + i * 40}deg)` : undefined }}>{e}</div>;
      })}
    </>
  );

/* ======================= 1. LAS 4 ESTACIONES ======================= */
export const EST_DUR = 15;
const ESTS = [
  { n: 'Primavera 🌸', cielo: '#bfe3ff', cielo2: '#ffe9f2', piso: '#9ad67e', copa: '#f7b6cf', copa2: '#8fd16a' },
  { n: 'Verano ☀️', cielo: '#6ec6ff', cielo2: '#fff4c2', piso: '#5fbf4f', copa: '#3e9e4a', copa2: '#2f8a3e' },
  { n: 'Otoño 🍂', cielo: '#ffcf9e', cielo2: '#ffe8c9', piso: '#c9a25a', copa: '#e8892b', copa2: '#c8641e' },
  { n: 'Invierno ❄️', cielo: '#9fb3cf', cielo2: '#e6eef8', piso: '#f2f6fb', copa: '#ffffff', copa2: '#dfe8f2' },
  { n: 'Primavera 🌸', cielo: '#bfe3ff', cielo2: '#ffe9f2', piso: '#9ad67e', copa: '#f7b6cf', copa2: '#8fd16a' },
];
const DUR_E = 3.4;
export const Estaciones: React.FC = () => {
  const t = useCurrentFrame() / MOM_FPS;
  const s = Math.min(3, Math.floor(t / DUR_E));
  const fase = (t - s * DUR_E) / DUR_E;
  const u = s < 4 ? interpolate(fase, [0.82, 1], [0, 1], clamp) : 0; // mezcla con la siguiente estación
  const A = ESTS[s], B = ESTS[s + 1];
  const col = (k2: keyof typeof A) => mezcla(A[k2] as string, B[k2] as string, u);
  const peso = (i: number) => (i === s ? 1 - u : i === s + 1 ? u : 0) + (i === 0 && t > 4 * DUR_E ? 1 : 0);
  const c = camara([[0, 540, 960, 1.05], [7, 548, 985, 1.11], [13.4, 540, 970, 1.08], [EST_DUR, 540, 960, 1.05]], t);
  // se van acercando cada estación
  const sep = k(t, [0, 3, 6.4, 9.8, 13.2, 13.8, 15], [260, 260, 200, 150, 110, 260, 260]);
  const inclina = k(t, [7.5, 8.3, 13.2, 13.8], [0, -7, -7, 0]);
  const resp = 1 + Math.sin(t * 3) * 0.012;
  const bufanda = interpolate(t, [10.4, 10.9, 13.4, 13.7], [0, 1, 1, 0], clamp);
  const etiqueta = interpolate(fase, [0, 0.12, 0.8, 0.95], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Mundo c={c}>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${col('cielo')} 0%, ${col('cielo2')} 70%, ${col('piso')} 70%, ${col('piso')} 100%)` }} />
        {/* sol de verano */}
        <div style={{ position: 'absolute', left: 760, top: 420, width: 180, height: 180, borderRadius: '50%', background: '#FFE14D', boxShadow: '0 0 80px 40px rgba(255,225,77,0.5)', opacity: peso(1) }} />
        {/* árbol */}
        <div style={{ position: 'absolute', left: 190, top: 900, width: 80, height: 560, background: '#7a4a2a', border: `8px solid ${LINE}`, borderRadius: 20 }} />
        {[[-70, -40], [70, -70]].map(([dx, dy], i) => (
          <div key={i} style={{ position: 'absolute', left: 230 + dx - 50, top: 1000 + dy, width: 100, height: 14, background: '#7a4a2a', border: `5px solid ${LINE}`, borderRadius: 7, transform: `rotate(${dx > 0 ? -35 : dx < 0 ? 35 : 90}deg)` }} />
        ))}
        <div style={{ position: 'absolute', left: 230 - 300, top: 560, width: 600, height: 520, borderRadius: '48% 52% 45% 55%', background: `radial-gradient(circle at 40% 35%, ${col('copa')}, ${col('copa2')})`, border: `8px solid ${LINE}`, opacity: 1 - peso(3) }} />
        {/* nieve sobre el árbol en invierno */}
        {[[-70, -40], [70, -70]].map(([dx, dy], i) => (
          <div key={i} style={{ position: 'absolute', left: 230 + dx - 40, top: 985 + dy, width: 80, height: 16, background: '#fff', borderRadius: 8, border: `4px solid ${LINE}`, transform: `rotate(${dx > 0 ? -35 : dx < 0 ? 35 : 90}deg)`, opacity: peso(3) }} />
        ))}
        {/* banca */}
        <div style={{ position: 'absolute', left: 300, top: 1290, width: 640, height: 40, background: '#a8693c', border: `7px solid ${LINE}`, borderRadius: 10 }} />
        <div style={{ position: 'absolute', left: 300, top: 1350, width: 640, height: 40, background: '#a8693c', border: `7px solid ${LINE}`, borderRadius: 10 }} />
        <div style={{ position: 'absolute', left: 280, top: 1430, width: 680, height: 46, background: '#b9784a', border: `7px solid ${LINE}`, borderRadius: 12 }} />
        {[330, 890].map((x) => <div key={x} style={{ position: 'absolute', left: x, top: 1470, width: 30, height: 110, background: '#555', border: `6px solid ${LINE}` }} />)}
        {/* los dos */}
        <Spr src="argos-perfil/sentado" x={620 - sep / 2} y={1440} h={360} flip sy={resp} />
        <Spr src="laika-perfil/sentada" x={620 + sep / 2} y={1442} h={350} sy={resp} rot={inclina} />
        {/* bufanda compartida en invierno */}
        {bufanda > 0.02 && (
          <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, opacity: bufanda }}>
            <path d={`M${620 - sep / 2 - 40} 1312 Q${620} ${1352} ${620 + sep / 2 + 40} 1318`} stroke="#c8102e" strokeWidth={34} fill="none" strokeLinecap="round" />
            <path d={`M${620 - sep / 2 - 40} 1312 Q${620} ${1352} ${620 + sep / 2 + 40} 1318`} stroke={LINE} strokeWidth={4} fill="none" strokeDasharray="12 18" />
            <rect x={620 - 20} y={1330} width={40} height={80} rx={10} fill="#c8102e" stroke={LINE} strokeWidth={5} />
          </svg>
        )}
        {/* helado en verano */}
        <div style={{ position: 'absolute', left: 620 + sep / 2 + 80, top: 1190, fontSize: 90, opacity: peso(1), transform: `rotate(${Math.sin(t * 3) * 6}deg)` }}>🍦</div>
        {/* corazoncito que crece con las estaciones */}
        <div style={{ position: 'absolute', left: 620 - 40, top: 960 - (t % 1.6) * 30, fontSize: 60 + k(t, [0, 13], [0, 50]), opacity: interpolate(t, [2, 3], [0, 1], clamp) * (0.6 + 0.4 * Math.abs(Math.sin(t * 3))) }}>💕</div>
      </Mundo>
      <Particulas t={t} e="🌸" n={14} op={peso(0)} vel={90} />
      <Particulas t={t} e="🦋" n={5} op={peso(1)} vel={40} giro={false} size={56} />
      <Particulas t={t} e="🍂" n={16} op={peso(2)} vel={150} />
      <Particulas t={t} e="❄️" n={22} op={peso(3)} vel={110} size={34} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 230, display: 'flex', justifyContent: 'center', opacity: etiqueta }}>
        <div style={{ background: 'rgba(255,255,255,0.9)', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 50, padding: '12px 34px', borderRadius: 999, border: `5px solid ${LINE}`, color: LINE }}>{ESTS[Math.min(4, Math.floor(t / DUR_E))].n}</div>
      </div>
      <Texto a="Todas las estaciones… contigo 💕" t={t} />
      <Audio src={staticFile('momentos/estaciones.wav')} />
    </AbsoluteFill>
  );
};

/* ======================= 2. EL TIEMPO SIN TI ======================= */
export const TIE_DUR = 13;
const LLEGA = 6.6;
const Reloj: React.FC<{ t: number }> = ({ t }) => {
  // sin ti: el segundero avanza a saltitos lentísimos · contigo: todo gira rapidísimo
  const seg = t < LLEGA ? Math.floor(t / 1.2) * 6 : Math.floor(LLEGA / 1.2) * 6 + (t - LLEGA) * 1800;
  const min = t < LLEGA ? 50 : 50 + (t - LLEGA) * 260;
  const hora = t < LLEGA ? 300 : 300 + (t - LLEGA) * 40;
  const mano = (ang: number, l: number, w: number, c: string) => <div style={{ position: 'absolute', left: 170 - w / 2, top: 170 - l, width: w, height: l, background: c, borderRadius: w, transformOrigin: '50% 100%', transform: `rotate(${ang}deg)` }} />;
  return (
    <div style={{ position: 'absolute', left: 540 - 170, top: 640, width: 340, height: 340, borderRadius: '50%', background: '#fffaf0', border: `14px solid #8a5a3c`, outline: `6px solid ${LINE}` }}>
      {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 165, top: 12, width: 10, height: 26, background: LINE, borderRadius: 5, transformOrigin: '5px 158px', transform: `rotate(${i * 30}deg)` }} />)}
      {mano(hora, 90, 16, LINE)}
      {mano(min, 130, 11, LINE)}
      {mano(seg, 140, 5, '#e8132b')}
      <div style={{ position: 'absolute', left: 156, top: 156, width: 28, height: 28, borderRadius: '50%', background: '#e8132b', border: `5px solid ${LINE}` }} />
    </div>
  );
};
export const TiempoSinTi: React.FC = () => {
  const t = useCurrentFrame() / MOM_FPS;
  const gris = k(t, [LLEGA, LLEGA + 0.9], [1, 0]);
  const c = camara([
    [0, 540, 1150, 1.1], [1.6, 540, 1150, 1.15],
    [1.601, 540, 810, 2.6], [4.0, 540, 810, 2.9], // close-up al reloj
    [4.001, 330, 1380, 3.0], [5.6, 330, 1380, 3.3], // close-up a Laika
    [5.601, 600, 1150, 1.15], [LLEGA + 0.9, 600, 1150, 1.2],
    [8.0, 540, 900, 1.6], [9.4, 560, 1100, 1.25], // reloj girando y luego los dos
    [TIE_DUR, 560, 1150, 1.12],
  ], t);
  const resp = 1 + Math.sin(t * 3) * 0.012;
  const abierta = k(t, [LLEGA - 0.3, LLEGA, LLEGA + 1.3, LLEGA + 1.7], [0, 1, 1, 0]);
  const vuelo = t > LLEGA ? (t - LLEGA) * 1.6 : 0; // ciclos de día/noche por segundo
  const dia = t < LLEGA ? 0.6 : 0.5 + 0.5 * Math.cos(vuelo * Math.PI * 2);
  let laika: React.ReactNode;
  const TH = 420, w = TH * (352 / 336);
  if (t < LLEGA)
    laika = (
      <>
        <div style={{ position: 'absolute', left: 330 - w / 2 + 0.29 * w, top: 1660 - TH + 0.72 * TH, width: 0.42 * w, height: 0.26 * TH, borderRadius: '50%', background: '#fffaf5' }} />
        <Spr src="modelos/laika/triste" x={330} y={1660} h={TH} rot={Math.sin(t * 0.8) * 2} sy={1 + Math.sin(t * 1.2) * 0.01} />
      </>
    );
  else laika = <Spr src={Math.floor(t * 2) % 2 ? 'laika-perfil/celebra' : 'laika-perfil/saluda'} x={330 + Math.sin(t * 2) * 30} y={1660 - Math.abs(Math.sin(t * 7)) * 40} h={460} rot={Math.sin(t * 7) * 5} />;
  const ax = k(t, [LLEGA, LLEGA + 1.0], [960, 640], Easing.out(Easing.quad));
  const argos = t >= LLEGA ? <Spr src={t < LLEGA + 1 ? 'argos-hoja/de-pie' : Math.floor(t * 2 + 1) % 2 ? 'argos-perfil/celebra' : 'argos-perfil/saluda'} x={ax + (t > LLEGA + 1 ? Math.sin(t * 2 + 1) * 30 : 0)} y={1660 - Math.abs(Math.sin(t * 7 + 1)) * 40} h={540} rot={Math.sin(t * 7 + 1) * 5} /> : null;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Mundo c={c} filtro={`grayscale(${gris}) brightness(${1 - gris * 0.12})`}>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg,#ffe3c4 0%,#f6cfa8 78%,#b98a62 78%,#a77a54 100%)' }} />
        {/* ventana: el día y la noche pasan volando cuando él llega */}
        <div style={{ position: 'absolute', left: 90, top: 380, width: 260, height: 360, border: '14px solid #fff', outline: `6px solid ${LINE}`, overflow: 'hidden', background: mezcla('#14204a', '#8fd0ff', dia) }}>
          <div style={{ position: 'absolute', left: 90 + Math.sin(vuelo * Math.PI * 2) * 90, top: 150 - Math.cos(vuelo * Math.PI * 2) * 110, width: 80, height: 80, borderRadius: '50%', background: dia > 0.5 ? '#FFE14D' : '#f4f1d0' }} />
        </div>
        <Reloj t={t} />
        {/* sillón */}
        <div style={{ position: 'absolute', left: 80, top: 1360, width: 560, height: 220, background: '#5f8fc0', borderRadius: '50px 50px 16px 16px', border: `8px solid ${LINE}` }} />
        {/* puerta */}
        <div style={{ position: 'absolute', left: 760, top: 900, width: 260, height: 760, background: 'linear-gradient(180deg,#bfe6ff,#fff3c4)', border: `10px solid ${LINE}` }} />
        <div style={{ position: 'absolute', left: 760, top: 900, width: 260, height: 760, background: '#9a6440', border: `8px solid ${LINE}`, transformOrigin: '100% 50%', transform: `perspective(1400px) rotateY(${-abierta * 78}deg)` }}>
          <div style={{ position: 'absolute', left: 22, top: 360, width: 50, height: 16, borderRadius: 8, background: '#FFD400', border: `4px solid ${LINE}` }} />
        </div>
        {laika}
        {argos}
        {t > LLEGA + 1 && Array.from({ length: 8 }, (_, i) => {
          const p = ((t - LLEGA) * 0.6 + i / 8) % 1;
          return <div key={i} style={{ position: 'absolute', left: 480 + Math.cos(i * 0.8) * p * 280 - 25, top: 1250 - p * 320, fontSize: 50, opacity: 1 - p }}>{['💗', '✨', '💖', '⭐'][i % 4]}</div>;
        })}
        {t < LLEGA && t > 4 && <div style={{ position: 'absolute', left: 390, top: 1180 - ((t - 4) % 1.5) * 50, fontSize: 50, opacity: 0.8 - ((t - 4) % 1.5) * 0.5 }}>💭</div>}
      </Mundo>
      {/* destello de color cuando llega */}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 80% 60%, rgba(255,240,200,0.9), transparent 60%)', opacity: interpolate(t, [LLEGA, LLEGA + 0.2, LLEGA + 1], [0, 1, 0], clamp) }} />
      {/* rayas de velocidad del tiempo */}
      {t > LLEGA + 0.5 && t < 9.5 && Array.from({ length: 10 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', left: 540, top: 960, width: 900, height: 6, background: 'rgba(255,255,255,0.35)', transformOrigin: '0 50%', transform: `rotate(${i * 36 + t * 300}deg) translateX(${200 + ((t * 900 + i * 100) % 600)}px)` }} />
      ))}
      <Texto a="Cuando no estás, el tiempo no pasa…" b="Contigo las horas vuelan 💕" desde={LLEGA + 0.4} t={t} />
      <Audio src={staticFile('momentos/tiempo.wav')} />
    </AbsoluteFill>
  );
};

/* ======================= 3. VISTO DESDE ARRIBA ======================= */
export const ARR_DUR = 11;
const REVELA = 7.2;
export const DesdeArriba: React.FC = () => {
  const t = useCurrentFrame() / MOM_FPS;
  const c = camara([[0, 540, 1080, 2.7, -18], [3.6, 540, 1090, 2.9, -14], [REVELA, 540, 990, 1.06, 0], [ARR_DUR, 540, 990, 1.08, 0]], t);
  const resp = 1 + Math.sin(t * 1.8) * 0.025;
  const traza = interpolate(t, [REVELA - 0.4, REVELA + 1.2], [0, 1], clamp);
  const brillo = interpolate(t, [REVELA + 1.0, REVELA + 1.4, ARR_DUR], [0, 1, 0.75], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0b0b1a' }}>
      <Mundo c={c}>
        {/* piso y cama vista desde arriba */}
        <AbsoluteFill style={{ background: 'repeating-linear-gradient(90deg,#5a3b2a 0 120px,#4e3324 120px 240px)' }} />
        <div style={{ position: 'absolute', left: 110, top: 380, width: 860, height: 1380, background: '#e9e4f2', border: `10px solid ${LINE}`, borderRadius: 30 }} />
        <div style={{ position: 'absolute', left: 90, top: 330, width: 900, height: 90, background: '#7a4a2a', border: `10px solid ${LINE}`, borderRadius: 20 }} />
        {[[170, 440], [560, 440]].map(([x, y], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: 350, height: 200, background: '#fff', border: `7px solid ${LINE}`, borderRadius: 50 }} />)}
        <div style={{ position: 'absolute', left: 110, top: 1300, width: 860, height: 460, background: 'repeating-linear-gradient(45deg,#9cc5ea 0 40px,#8db8e2 40px 80px)', borderTop: `8px solid ${LINE}`, borderRadius: '0 0 30px 30px' }} />
        {/* luz de luna en la cama */}
        <div style={{ position: 'absolute', left: 140, top: 520, width: 520, height: 900, background: 'linear-gradient(160deg, rgba(220,230,255,0.35), transparent 70%)', transform: 'skewX(-12deg)' }} />
        {/* los dos acurrucados: sus espaldas forman el corazón */}
        <Spr src="argos-perfil/dormir" x={400} y={1170} h={300} flip rot={55} sy={resp} origen="50% 50%" />
        <Spr src="laika-perfil/acurrucada" x={690} y={1180} h={330} rot={-52} sy={resp} origen="50% 50%" />
        {/* corazón que se dibuja alrededor de los dos */}
        <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d="M540 1460 C 300 1300, 170 1100, 290 930 C 390 800, 520 850, 540 960 C 560 850, 690 800, 790 930 C 910 1100, 780 1300, 540 1460 Z" fill="none" stroke="#ffd6e6" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - traza} style={{ filter: `drop-shadow(0 0 ${12 + brillo * 18}px #ff7ab0)` }} opacity={0.95} />
        </svg>
        {t < REVELA && [0, 1, 2].map((i) => {
          const p = ((t * 0.7 + i * 0.33) % 1);
          return <div key={i} style={{ position: 'absolute', left: 560 + p * 80, top: 1000 - p * 120, fontSize: 36 + i * 8, opacity: 1 - p }}>💤</div>;
        })}
      </Mundo>
      {/* tono de noche y viñeta */}
      <AbsoluteFill style={{ background: 'rgba(20,30,80,0.32)', mixBlendMode: 'multiply' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, transparent 50%, rgba(0,0,0,0.5) 100%)' }} />
      {t > REVELA + 0.8 && Array.from({ length: 12 }, (_, i) => {
        const p = ((t - REVELA) * 0.4 + i / 12) % 1;
        return <div key={i} style={{ position: 'absolute', left: ((i * 233) % 1000) + 20, top: 1500 - p * 900, fontSize: 30 + (i % 3) * 10, opacity: (1 - p) * 0.9 }}>{i % 3 ? '✨' : '💗'}</div>;
      })}
      <Texto a="De cerca, solo están dormidos…" b="desde arriba se nota: encajamos perfecto 💕" desde={REVELA + 0.6} t={t} />
      <Audio src={staticFile('momentos/arriba.wav')} />
    </AbsoluteFill>
  );
};
