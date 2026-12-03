import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import ANCLAS from './navidad_anclas.json';

// "Nuestra primera Navidad": close-up a la estrella que parpadea → enciende → la cámara se aleja → besito con gorros.
// Cámara virtual sobre un mundo de 1080x1920. Sin diálogo; texto fijo arriba. Audio en public/navidad/audio.wav
export const NAV_FPS = 30;
export const NAV_DUR = 15;
export const NAV_FRAMES = NAV_DUR * NAV_FPS;
const LINE = '#3a1f14';
const PISO = 1660;
const ESTRELLA = { x: 650, y: 455 };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });

/* -------- tiempos -------- */
const ENCIENDE = 3.2; // la estrella por fin prende
const BESO = 8.7; // las naricitas se tocan

/* -------- gorro de Santa en coordenadas del dibujo (fracciones) -------- */
const GORRO: Record<string, { x: number; y: number; w: number; r: number }> = {
  'argos-perfil/sentado': { x: 0.38, y: 0.07, w: 0.56, r: -14 },
  'argos-hoja/perfil-der': { x: 0.6, y: 0.05, w: 0.5, r: 12 },
  'argos-perfil/enamorado': { x: 0.49, y: 0.07, w: 0.62, r: -10 },
  'laika-perfil/sentada': { x: 0.3, y: 0.09, w: 0.5, r: -20 },
  'laika-perfil/perfil-der': { x: 0.4, y: 0.07, w: 0.48, r: -16 },
  'laika-perfil/pensando': { x: 0.32, y: 0.08, w: 0.5, r: -20 },
};
const Gorro: React.FC = () => (
  <svg viewBox="-50 -70 100 80" width="100%" height="100%" style={{ overflow: 'visible' }}>
    <path d="M-44 0 Q-6 -78 40 -52 Q22 -30 34 0 Z" fill="#e8132b" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
    <path d="M-30 -20 Q-4 -60 26 -44" stroke="#ff5a6e" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.7} />
    <rect x={-50} y={-10} width={92} height={20} rx={10} fill="#fff" stroke={LINE} strokeWidth={5} />
    <circle cx={42} cy={-52} r={11} fill="#fff" stroke={LINE} strokeWidth={5} />
  </svg>
);
const Perro: React.FC<{ src: string; x: number; y: number; h: number; flip?: boolean; rot?: number; sx?: number; sy?: number; gorro?: boolean }> = ({ src, x, y, h, flip, rot = 0, sx = 1, sy = 1, gorro = true }) => {
  const ar = (ANCLAS as Record<string, { ar: number }>)[src]?.ar ?? 0.8;
  const w = h * ar;
  const g = GORRO[src];
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h, transform: `scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: '50% 100%' }}>
      <Img src={staticFile(`${src}.png`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {gorro && g && (
        <div style={{ position: 'absolute', left: `${(g.x - g.w / 2) * 100}%`, top: `${g.y * 100 - g.w * 80 * 0.62 / ar}%`, width: `${g.w * 100}%`, height: `${g.w * 80 * 0.8 / ar}%`, transform: `rotate(${g.r}deg)`, transformOrigin: '50% 90%' }}>
          <Gorro />
        </div>
      )}
    </div>
  );
};

/* -------- estrella y árbol -------- */
const brilloEstrella = (t: number) => {
  if (t >= ENCIENDE) return 1;
  // parpadeo de foco que falla: patrón irregular, cada vez más largo encendido
  const pat = [
    [0.15, 0.22], [0.3, 0.34], [0.7, 0.95], [1.05, 1.1], [1.5, 1.62], [1.7, 1.75], [2.1, 2.5], [2.6, 2.66], [2.78, 2.9], [3.0, 3.12],
  ];
  const on = pat.some(([a, b]) => t >= a && t < b);
  return on ? 0.85 + 0.15 * Math.sin(t * 90) : 0.08;
};
const Estrella: React.FC<{ b: number; t: number }> = ({ b, t }) => {
  const burst = interpolate(t, [ENCIENDE, ENCIENDE + 0.15, ENCIENDE + 1.2], [0, 1, 0.25], clamp);
  return (
    <div style={{ position: 'absolute', left: ESTRELLA.x - 110, top: ESTRELLA.y - 110, width: 220, height: 220 }}>
      <div style={{ position: 'absolute', inset: -260, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,226,120,${0.55 * b + 0.4 * burst}) 0%, rgba(255,200,80,${0.25 * b}) 25%, transparent 60%)` }} />
      {burst > 0.02 &&
        Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: 108, top: 108, width: 6, height: 240 * burst, background: 'linear-gradient(#fff6c8, transparent)', transformOrigin: '50% 0', transform: `rotate(${i * 30 + t * 20}deg)`, opacity: burst }} />
        ))}
      <svg viewBox="-50 -50 100 100" width="100%" height="100%" style={{ position: 'absolute', inset: 0, transform: `rotate(${Math.sin(t * 1.3) * 4}deg)` }}>
        <path d="M0 -46 L13 -14 L46 -12 L20 9 L29 42 L0 23 L-29 42 L-20 9 L-46 -12 L-13 -14 Z" fill={b > 0.5 ? '#FFD84A' : '#8a7a4a'} stroke={LINE} strokeWidth={4} strokeLinejoin="round" />
        <path d="M0 -30 L7 -10 L-6 -8 Z" fill="#fff6c8" opacity={b > 0.5 ? 0.9 : 0.2} />
      </svg>
    </div>
  );
};

const LUCES = (() => {
  const out: { x: number; y: number; c: string }[] = [];
  const colores = ['#ff3b3b', '#ffd23b', '#3bff7a', '#3bc8ff', '#ff7ae0'];
  for (let fila = 0; fila < 9; fila++) {
    const y = 600 + fila * 112;
    const ancho = 70 + fila * 40;
    const n = 3 + fila;
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      out.push({ x: ESTRELLA.x - ancho + u * ancho * 2 + Math.sin(fila * 2 + i) * 10, y: y + Math.sin(u * Math.PI) * 26, c: colores[(i + fila) % colores.length] });
    }
  }
  return out;
})();

const Arbol: React.FC<{ t: number }> = ({ t }) => {
  const capas = [
    { y: 520, w: 190, h: 260 },
    { y: 680, w: 300, h: 300 },
    { y: 860, w: 410, h: 330 },
    { y: 1060, w: 520, h: 360 },
  ];
  return (
    <>
      {/* tronco */}
      <div style={{ position: 'absolute', left: ESTRELLA.x - 55, top: 1400, width: 110, height: 170, background: '#7a4a2a', border: `8px solid ${LINE}`, borderRadius: 10 }} />
      {capas.map((c, i) => (
        <svg key={i} viewBox="0 0 100 100" preserveAspectRatio="none" width={c.w * 2} height={c.h} style={{ position: 'absolute', left: ESTRELLA.x - c.w, top: c.y }}>
          <path d="M50 0 L100 92 Q75 100 50 94 Q25 100 0 92 Z" fill={['#2f8a4a', '#2a7d43', '#26723d', '#216636'][i]} stroke={LINE} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      ))}
      {/* guirnalda */}
      {[640, 830, 1030, 1250].map((y, i) => (
        <svg key={i} width={1080} height={160} style={{ position: 'absolute', left: 0, top: y }}>
          <path d={`M${ESTRELLA.x - 90 - i * 100} 20 Q${ESTRELLA.x} ${120 + i * 10} ${ESTRELLA.x + 90 + i * 100} 30`} stroke="#f2c14e" strokeWidth={10} fill="none" strokeLinecap="round" />
        </svg>
      ))}
      {/* esferas */}
      {[[560, 760, '#e8132b'], [720, 900, '#3d7bd9'], [530, 1010, '#f2c14e'], [790, 1140, '#e8132b'], [470, 1250, '#3d7bd9'], [700, 1330, '#f2c14e'], [860, 1300, '#e0559a']].map(([x, y, c], i) => (
        <div key={i} style={{ position: 'absolute', left: (x as number) - 30, top: y as number, width: 60, height: 60, borderRadius: '50%', background: c as string, border: `6px solid ${LINE}`, boxShadow: 'inset -8px -8px 0 rgba(0,0,0,0.18), inset 8px 8px 0 rgba(255,255,255,0.35)' }} />
      ))}
      {/* foquitos: se prenden de arriba hacia abajo después de la estrella */}
      {LUCES.map((l, i) => {
        const on = interpolate(t, [ENCIENDE + 0.3 + (l.y - 600) / 1000 * 2.2, ENCIENDE + 0.45 + (l.y - 600) / 1000 * 2.2], [0, 1], clamp);
        const tw = on * (0.75 + 0.25 * Math.sin(t * 4 + i * 1.7));
        return (
          <div key={i} style={{ position: 'absolute', left: l.x - 14, top: l.y - 14, width: 28, height: 28, borderRadius: '50%', background: on > 0.05 ? l.c : '#3a3a3a', border: `4px solid ${LINE}`, boxShadow: on > 0.05 ? `0 0 ${30 * tw}px ${12 * tw}px ${l.c}` : undefined }} />
        );
      })}
      {/* regalos */}
      {[[420, 150, 120, '#3d7bd9', '#ffd23b'], [880, 170, 140, '#e8132b', '#fff'], [760, 120, 100, '#2fb36b', '#e8132b']].map(([x, w, h, c, l], i) => (
        <div key={i} style={{ position: 'absolute', left: (x as number) - (w as number) / 2, top: PISO - (h as number) - 10, width: w as number, height: h as number, background: c as string, border: `6px solid ${LINE}`, borderRadius: 8 }}>
          <div style={{ position: 'absolute', left: (w as number) / 2 - 14, top: 0, width: 28, height: '100%', background: l as string }} />
        </div>
      ))}
    </>
  );
};

const Cuarto: React.FC<{ t: number; calido: number }> = ({ t, calido }) => (
  <>
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${calido > 0.5 ? '#3b2a4a' : '#141428'} 0%, ${calido > 0.5 ? '#5a3a52' : '#1d1d38'} 78%, #2a1d1d 78%, #3a2620 100%)` }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #4a3352 0%, #7a4f5e 78%, #5a3a2c 78%, #6e4733 100%)', opacity: calido }} />
    {/* ventana con nieve */}
    <div style={{ position: 'absolute', left: 70, top: 380, width: 300, height: 420, background: 'linear-gradient(180deg,#0c1533,#1d2e63)', border: '16px solid #e9e2f0', outline: `6px solid ${LINE}`, borderRadius: 12, overflow: 'hidden' }}>
      {Array.from({ length: 16 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', left: (i * 53) % 280, top: ((t * (40 + (i % 5) * 12) + i * 70) % 460) - 20, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, borderRadius: '50%', background: '#fff', opacity: 0.85 }} />
      ))}
    </div>
    {/* tapete */}
    <div style={{ position: 'absolute', left: 60, top: PISO - 50, width: 960, height: 120, borderRadius: '50%', background: '#8a3b45', opacity: 0.8 }} />
    {/* luz cálida del árbol sobre el cuarto */}
    <div style={{ position: 'absolute', left: ESTRELLA.x - 700, top: 300, width: 1400, height: 1500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,110,0.35), transparent 65%)', opacity: calido }} />
  </>
);

/* -------- cámara: [tiempo, foco x, foco y, zoom] -------- */
const CAM: [number, number, number, number][] = [
  [0, ESTRELLA.x, ESTRELLA.y, 4.2],
  [ENCIENDE, ESTRELLA.x, ESTRELLA.y, 4.6], // empuja un poco cuando prende
  [ENCIENDE + 0.35, ESTRELLA.x, ESTRELLA.y + 30, 3.9],
  [6.0, 540, 960, 1.04], // se aleja: plano general
  [7.2, 530, 975, 1.06],
  [8.4, 395, 1330, 2.15], // se acerca a los dos (plano medio)
  [10.3, 400, 1320, 2.3],
  [12.3, 540, 960, 1.04], // vuelve al plano general
  [13.4, 545, 955, 1.06],
  [15.0, ESTRELLA.x, ESTRELLA.y, 4.2], // sube a la estrella para cerrar el bucle
];
const camara = (t: number) => {
  const i = Math.max(0, CAM.findIndex((c, j) => j < CAM.length - 1 && t >= c[0] && t < CAM[j + 1][0]));
  const a = CAM[i], b = CAM[Math.min(i + 1, CAM.length - 1)];
  const u = b[0] === a[0] ? 0 : io(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  const lz = Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u; // zoom en escala logarítmica: se siente natural
  const pulso = Math.sin(t * 1.7) * 3 + Math.sin(t * 2.9) * 2; // cámara en mano, muy sutil
  return { x: a[1] + (b[1] - a[1]) * u + pulso, y: a[2] + (b[2] - a[2]) * u + Math.cos(t * 2.3) * 2, z: Math.exp(lz) };
};

export const PrimeraNavidad: React.FC = () => {
  const t = useCurrentFrame() / NAV_FPS;
  const cam = camara(t);
  const b = brilloEstrella(t);
  const calido = interpolate(t, [ENCIENDE, ENCIENDE + 2.5], [0, 1], clamp) * interpolate(t, [14.2, 15], [1, 0.15], clamp);
  const resp = 1 + Math.sin(t * 3) * 0.012;

  // personajes según el momento
  let perros: React.ReactNode;
  if (t < 7.6 || t > 11.6) {
    perros = (
      <>
        <Perro src="argos-perfil/sentado" x={250} y={PISO} h={430} sy={resp} />
        <Perro src="laika-perfil/sentada" x={470} y={PISO + 4} h={420} sy={resp} />
      </>
    );
  } else if (t < 10.0) {
    // de perfil, se acercan y se dan el besito
    const acerca = k(t, [7.7, BESO], [70, 0]);
    const inclina = k(t, [8.2, BESO, BESO + 0.7, BESO + 1.0], [0, -5, -5, 0]);
    const muak = interpolate(t, [BESO, BESO + 0.1, BESO + 0.25], [1, 0.95, 1], clamp);
    perros = (
      <>
        <Perro src="argos-hoja/perfil-der" x={240 - acerca * 0.3} y={PISO} h={420} sy={resp} />
        <Perro src="laika-perfil/perfil-der" x={575 + acerca} y={PISO - 30} h={455} flip rot={inclina} sy={muak} />
      </>
    );
  } else {
    const lt = t - 10.0;
    const s = interpolate(lt, [0, 0.12, 0.3, 0.45], [0.85, 1.08, 0.97, 1], clamp);
    perros = (
      <>
        <Perro src="argos-perfil/enamorado" x={270} y={PISO - Math.abs(Math.sin(lt * 6)) * 20} h={440 * s} sx={1 / Math.sqrt(s)} rot={Math.sin(t * 5) * 3} />
        <Perro src="laika-perfil/pensando" x={520} y={PISO} h={450} rot={-6 + Math.sin(t * 3) * 2} sy={resp} />
      </>
    );
  }
  const besoS = interpolate(t, [BESO, BESO + 0.2], [0, 1], { ...clamp, easing: Easing.out(Easing.back(3)) });
  const corazones = t > BESO && t < 13.8;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0b0b18' }}>
      {/* mundo visto por la cámara */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${540 - cam.x * cam.z}px, ${960 - cam.y * cam.z}px) scale(${cam.z})` }}>
        <Cuarto t={t} calido={calido} />
        <Arbol t={t} />
        <Estrella b={b} t={t} />
        {perros}
        {t > BESO && t < BESO + 1.6 && (
          <div style={{ position: 'absolute', left: 365, top: 1240, fontSize: 70, transform: `scale(${besoS}) rotate(-12deg)`, opacity: interpolate(t, [BESO + 1.2, BESO + 1.6], [1, 0], clamp) }}>💋</div>
        )}
        {corazones &&
          Array.from({ length: 10 }, (_, i) => {
            const p = ((t - BESO) * 0.55 + i / 10) % 1;
            const ang = -Math.PI / 2 + (i / 10 - 0.5) * 2.2;
            return <div key={i} style={{ position: 'absolute', left: 395 + Math.cos(ang) * p * 260 - 25, top: 1280 + Math.sin(ang) * p * 260 - p * 120, fontSize: 42 + (i % 3) * 12, opacity: (1 - p) * interpolate(t, [13.2, 13.8], [1, 0], clamp) }}>{['💗', '💖', '❤️', '💕'][i % 4]}</div>;
          })}
      </div>
      {/* luces desenfocadas en primer plano (profundidad), se mueven más rápido que el fondo */}
      {Array.from({ length: 9 }, (_, i) => {
        const bx = ((i * 260 + 120) % 1300) - 110 - (cam.x - 540) * 0.6;
        const by = ((i * 470 + 300) % 2100) - 90 - (cam.y - 960) * 0.4;
        const c = ['#ffd23b', '#ff7ae0', '#3bc8ff', '#ff3b3b'][i % 4];
        return <div key={i} style={{ position: 'absolute', left: bx, top: by, width: 140 + (i % 3) * 60, height: 140 + (i % 3) * 60, borderRadius: '50%', background: c, opacity: 0.16 * calido, filter: 'blur(22px)' }} />;
      })}
      {/* viñeta suave */}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, transparent 55%, rgba(0,0,0,0.45) 100%)' }} />
      {/* destello cuando prende la estrella */}
      <AbsoluteFill style={{ background: '#fff6d8', opacity: interpolate(t, [ENCIENDE, ENCIENDE + 0.08, ENCIENDE + 0.5], [0, 0.65, 0], clamp) }} />
      {/* texto fijo */}
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(255,255,255,0.94)', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 54, padding: '24px 34px', borderRadius: 26, textAlign: 'center', lineHeight: 1.2, boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}>
          Parece que es una Navidad cualquiera…
          {t >= BESO && (
            <div style={{ color: '#c8102e', transform: `scale(${interpolate(t, [BESO, BESO + 0.2, BESO + 0.35], [0.6, 1.08, 1], clamp)})` }}>pero es nuestra primera Navidad juntos 🎄💕</div>
          )}
        </div>
      </div>
      <Audio src={staticFile('navidad/audio.wav')} />
    </AbsoluteFill>
  );
};
