import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from './Modelos';
import { Personaje } from '../top5/Top5';

// "Siempre hay tiempo para las cosas importantes": Argos se va al trabajo, Laika se queda triste, él regresa por su besito.
// Cámara virtual con cortes y close-ups. Sin diálogo; el texto aparece hasta el besito. Audio: public/despedida/audio.wav
export const DES_FPS = 30;
export const DES_DUR = 14;
export const DES_FRAMES = DES_DUR * DES_FPS;
const LINE = '#3a1f14';
const PISO = 1660;
const PUERTA = { x0: 740, x1: 1020, y0: 860 };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });

const T = { sale: 2.2, cierra: 3.0, triste: 3.3, manija: 6.6, esperanza: 7.3, abre: 8.0, beso: 9.5, adios: 11.6, cierraFin: 13.4 };
const LX = 330; // Laika
const LAIKA_CARA = { x: LX, y: 1365 };
const TH = 430; // alto de Laika triste
const LAGRIMA = { x: LX - TH * (352 / 336) / 2 + 0.6 * TH * (352 / 336), y: PISO - TH + 0.53 * TH };

/* -------- cámara: [tiempo, foco x, foco y, zoom]; dos llaves casi juntas = corte -------- */
const CAM: [number, number, number, number][] = [
  [0, 560, 1180, 1.18],
  [2.6, 600, 1160, 1.22],
  [T.cierra + 0.25, 600, 1160, 1.22],
  [T.cierra + 0.251, LAIKA_CARA.x, LAIKA_CARA.y, 2.7], // corte a Laika
  [5.5, LAIKA_CARA.x, LAIKA_CARA.y - 10, 3.3], // se acerca despacio mientras se pone triste
  [5.501, 880, 1230, 2.3], // corte a la puerta
  [T.esperanza - 0.1, 880, 1220, 2.5],
  [T.esperanza, LAIKA_CARA.x, LAIKA_CARA.y, 3.0], // corte a su carita
  [T.abre - 0.05, LAIKA_CARA.x, LAIKA_CARA.y - 5, 3.05],
  [T.abre, 620, 1180, 1.35], // corte: plano medio, entra otra vez
  [T.beso - 0.4, 480, 1230, 1.8], // se acerca al besito
  [T.beso + 1.0, 470, 1220, 2.05],
  [T.adios, 560, 1180, 1.25],
  [DES_DUR, 560, 1180, 1.18],
];
const camara = (t: number) => {
  let i = 0;
  for (let j = 0; j < CAM.length - 1; j++) if (t >= CAM[j][0]) i = j;
  const a = CAM[i], b = CAM[Math.min(i + 1, CAM.length - 1)];
  const u = b[0] === a[0] ? 0 : io(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  const z = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);
  return { x: a[1] + (b[1] - a[1]) * u + Math.sin(t * 1.6) * 2.5, y: a[2] + (b[2] - a[2]) * u + Math.cos(t * 2.1) * 2, z };
};

/* -------- escenario -------- */
const Recibidor: React.FC<{ t: number; abierta: number }> = ({ t, abierta }) => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#f3e3cf 0%,#ead2b6 78%,#b98a62 78%,#a77a54 100%)' }} />
    {/* cuadro y perchero */}
    <div style={{ position: 'absolute', left: 120, top: 640, width: 220, height: 170, background: '#fff6e8', border: `10px solid #8a5a3c`, outline: `5px solid ${LINE}` }}>
      <div style={{ position: 'absolute', inset: 18, borderRadius: '50%', background: '#ffc2d4', fontSize: 70, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>💕</div>
    </div>
    <div style={{ position: 'absolute', left: 560, top: 760, width: 16, height: 880, background: '#7a4a2a', border: `5px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 520, top: 760, width: 96, height: 16, background: '#7a4a2a', border: `5px solid ${LINE}`, borderRadius: 8 }} />
    {/* tapete de entrada */}
    <div style={{ position: 'absolute', left: 700, top: PISO - 30, width: 360, height: 70, borderRadius: 18, background: '#c0607a', border: `6px solid ${LINE}` }} />
    {/* puerta: hueco con la luz de afuera y la hoja que se abre desde la bisagra derecha */}
    <div style={{ position: 'absolute', left: PUERTA.x0 - 22, top: PUERTA.y0 - 22, width: PUERTA.x1 - PUERTA.x0 + 44, height: PISO - PUERTA.y0 + 22, background: '#7a4a2a', border: `8px solid ${LINE}`, borderRadius: '14px 14px 0 0' }} />
    <div style={{ position: 'absolute', left: PUERTA.x0, top: PUERTA.y0, width: PUERTA.x1 - PUERTA.x0, height: PISO - PUERTA.y0, background: 'linear-gradient(180deg,#bfe6ff,#fff3c4)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -40, bottom: 0, width: 400, height: 120, background: '#8fd18a' }} />
    </div>
    {abierta > 0.02 && <div style={{ position: 'absolute', left: PUERTA.x0 - 420, top: PUERTA.y0, width: 440, height: PISO - PUERTA.y0, background: 'linear-gradient(90deg, transparent, rgba(255,240,190,0.45))', clipPath: 'polygon(100% 0, 100% 100%, 0 100%, 60% 0)', opacity: abierta }} />}
  </>
);
const HojaPuerta: React.FC<{ abierta: number; manija: number }> = ({ abierta, manija }) => (
  <div style={{ position: 'absolute', left: PUERTA.x0, top: PUERTA.y0, width: PUERTA.x1 - PUERTA.x0, height: PISO - PUERTA.y0, transformOrigin: '100% 50%', transform: `perspective(1400px) rotateY(${-abierta * 78}deg)` }}>
    <div style={{ position: 'absolute', inset: 0, background: '#9a6440', border: `8px solid ${LINE}`, borderRadius: 6 }}>
      <div style={{ position: 'absolute', left: 30, top: 40, right: 30, height: 280, border: `6px solid ${LINE}`, borderRadius: 8, opacity: 0.5 }} />
      <div style={{ position: 'absolute', left: 30, top: 380, right: 30, height: 300, border: `6px solid ${LINE}`, borderRadius: 8, opacity: 0.5 }} />
      {/* manija */}
      <div style={{ position: 'absolute', left: 26, top: 380, width: 60, height: 18, borderRadius: 9, background: '#FFD400', border: `5px solid ${LINE}`, transformOrigin: '12px 50%', transform: `rotate(${manija}deg)` }} />
    </div>
  </div>
);
const Portafolio: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <div style={{ position: 'absolute', left: x - 70, top: y - 100, width: 140, height: 100, transform: `rotate(${rot}deg)`, transformOrigin: '50% 0' }}>
    <div style={{ position: 'absolute', left: 45, top: -22, width: 50, height: 30, border: `8px solid ${LINE}`, borderBottom: 'none', borderRadius: '14px 14px 0 0' }} />
    <div style={{ position: 'absolute', inset: 0, background: '#5a3a24', border: `6px solid ${LINE}`, borderRadius: 12 }} />
    <div style={{ position: 'absolute', left: 60, top: 30, width: 20, height: 14, background: '#FFD400', border: `3px solid ${LINE}`, borderRadius: 3 }} />
  </div>
);

export const BesoDespedida: React.FC = () => {
  const t = useCurrentFrame() / DES_FPS;
  const cam = camara(t);
  const resp = 1 + Math.sin(t * 3) * 0.012;
  // puerta
  const abierta = Math.max(k(t, [T.sale - 0.2, T.sale + 0.2, T.cierra - 0.15, T.cierra], [0, 1, 1, 0]), k(t, [T.abre, T.abre + 0.3, T.beso - 0.6, T.beso], [0, 1, 1, 0]), k(t, [T.adios + 0.6, T.adios + 0.9, T.cierraFin - 0.2, T.cierraFin], [0, 1, 1, 0]));
  const manija = t > T.manija && t < T.abre ? Math.sin((t - T.manija) * 30) * 22 * Math.exp(-(t - T.manija) * 1.5) : t >= T.abre && t < T.abre + 0.2 ? -30 : 0;
  // tristeza: color frío y viñeta
  const triste = k(t, [T.triste, T.triste + 0.8, T.esperanza, T.esperanza + 0.6], [0, 1, 1, 0]);

  /* Argos */
  let argos: React.ReactNode = null;
  if (t < T.cierra) {
    const x = k(t, [0.9, T.sale + 0.1, T.sale + 0.7], [620, 860, 1000]);
    const camina = t > 0.9 && t < T.sale + 0.7;
    const bob = camina ? -Math.abs(Math.sin(t * 9)) * 16 : 0;
    const fuera = k(t, [T.sale + 0.35, T.sale + 0.75], [1, 0]);
    argos = (
      <div style={{ opacity: fuera }}>
        <Personaje src="argos-hoja/de-pie" x={x} y={PISO + bob} h={560} acc={['traje', 'corbata']} sy={resp} rot={camina ? Math.sin(t * 9) * 2 : 0} />
        <Portafolio x={x + 120} y={PISO - 150 + bob} rot={camina ? Math.sin(t * 9) * 8 : 0} />
      </div>
    );
  } else if (t >= T.abre + 0.15 && t < T.adios) {
    // regresa corriendo y le da el besito
    const x = k(t, [T.abre + 0.15, T.beso - 0.55], [1000, 585], Easing.out(Easing.quad));
    const corre = t < T.beso - 0.55;
    const bob = corre ? -Math.abs(Math.sin(t * 12)) * 26 : 0;
    const ent = interpolate(t, [T.abre + 0.15, T.abre + 0.4], [0, 1], clamp);
    const pop = interpolate(t, [T.beso, T.beso + 0.1, T.beso + 0.28], [1, 1.05, 1], clamp);
    argos = (
      <div style={{ opacity: ent }}>
        <Personaje src="argos-hoja/de-pie" x={x} y={PISO + bob} h={560} acc={['traje', 'corbata']} sy={pop * resp} rot={corre ? Math.sin(t * 12) * 3 : 0} />
        <Portafolio x={x + 120} y={PISO - 150 + bob} rot={corre ? Math.sin(t * 12) * 10 : 0} />
        {t > T.beso && <div style={{ position: 'absolute', left: x - 120, top: PISO - 445, width: 70, height: 40, borderRadius: '50%', background: '#ff8fb0', opacity: 0.65 * Math.min(1, (t - T.beso) * 4), filter: 'blur(4px)' }} />}
      </div>
    );
  } else if (t >= T.adios) {
    // se despide feliz desde la puerta
    const x = k(t, [T.adios, T.adios + 0.9, T.cierraFin - 0.5, T.cierraFin - 0.1], [585, 860, 860, 1000]);
    const fuera = k(t, [T.cierraFin - 0.45, T.cierraFin - 0.1], [1, 0]);
    argos = (
      <div style={{ opacity: fuera }}>
        <Personaje src="argos-perfil/saluda" x={x} y={PISO - Math.abs(Math.sin(t * 7)) * 14} h={580} acc={['traje', 'corbata']} rot={Math.sin(t * 6) * 3} />
        <Portafolio x={x + 125} y={PISO - 150} />
      </div>
    );
  }

  /* Laika */
  let laika: React.ReactNode;
  if (t < T.triste) laika = <Spr src="laika-perfil/sentada" x={LX} y={PISO} h={440} sy={resp} />;
  else if (t < T.esperanza) {
    // carita triste (hoja nueva); un óvalo blanco detrás rellena la pancita que el recorte dejó transparente
    const w = TH * (352 / 336), l = LX - w / 2, tp = PISO - TH;
    laika = (
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${LX}px ${PISO}px`, transform: `rotate(${k(t, [T.triste, 5.0], [0, -3])}deg) scale(1, ${1 + Math.sin(t * 2) * 0.008})` }}>
        <div style={{ position: 'absolute', left: l + 0.29 * w, top: tp + 0.72 * TH, width: 0.42 * w, height: 0.26 * TH, borderRadius: '50%', background: '#fffaf5' }} />
        <Spr src="modelos/laika/triste" x={LX} y={PISO} h={TH} />
      </div>
    );
  }
  else if (t < T.beso - 0.5) laika = <Spr src="laika-perfil/pensando" x={LX} y={PISO} h={455} sy={interpolate(t, [T.esperanza, T.esperanza + 0.1, T.esperanza + 0.25], [0.9, 1.06, 1], clamp)} />;
  else if (t < T.beso + 1.4) {
    const inc = k(t, [T.beso - 0.5, T.beso, T.beso + 1.0, T.beso + 1.4], [0, 1, 1, 0]);
    laika = <Spr src="laika-perfil/perfil-der" x={LX + 55 * inc} y={PISO - 40 * inc} h={480} rot={inc * 8} />;
  } else laika = <Spr src={t < T.adios ? 'laika-perfil/celebra' : 'laika-perfil/saluda'} x={LX} y={PISO - Math.abs(Math.sin(t * 6)) * 14} h={470} rot={Math.sin(t * 5) * 3} />;

  const lagrima = t > 4.2 && t < T.esperanza ? ((t - 4.2) % 1.6) / 1.6 : -1;
  const texto = interpolate(t, [T.beso, T.beso + 0.25, T.beso + 0.4], [0, 1.06, 1], clamp);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#1a1210' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${540 - cam.x * cam.z}px, ${960 - cam.y * cam.z}px) scale(${cam.z})` }}>
        <Recibidor t={t} abierta={abierta} />
        {/* Argos pasa por detrás de la hoja de la puerta al salir/entrar */}
        {argos}
        <HojaPuerta abierta={abierta} manija={manija} />
        <div style={{ position: 'absolute', left: LX - 200, top: PISO - 22, width: 400, height: 44, borderRadius: '50%', background: 'rgba(80,40,20,0.15)' }} />
        {laika}
        {lagrima >= 0 && <div style={{ position: 'absolute', left: LAGRIMA.x - 14, top: LAGRIMA.y + lagrima * 90, fontSize: 34, opacity: 1 - lagrima * 0.6 }}>💧</div>}
        {t > T.esperanza && t < T.abre && <div style={{ position: 'absolute', left: LX + 40, top: LAIKA_CARA.y - 120, fontSize: 50, transform: `scale(${interpolate(t, [T.esperanza, T.esperanza + 0.2], [0, 1], clamp)})` }}>✨</div>}
        {t > T.beso && t < T.beso + 1.4 && (
          <div style={{ position: 'absolute', left: 440, top: PISO - 480, fontSize: 80, transform: `scale(${interpolate(t, [T.beso, T.beso + 0.2], [0, 1], { ...clamp, easing: Easing.out(Easing.back(3)) })}) rotate(-12deg)` }}>💋</div>
        )}
        {t > T.beso &&
          Array.from({ length: 10 }, (_, i) => {
            const p = ((t - T.beso) * 0.55 + i / 10) % 1;
            const ang = -Math.PI / 2 + (i / 10 - 0.5) * 2.2;
            return <div key={i} style={{ position: 'absolute', left: 470 + Math.cos(ang) * p * 300 - 25, top: PISO - 430 + Math.sin(ang) * p * 300 - p * 120, fontSize: 44 + (i % 3) * 12, opacity: (1 - p) * interpolate(t, [12.8, 13.6], [1, 0], clamp) }}>{['💗', '💖', '❤️', '💕'][i % 4]}</div>;
          })}
      </div>
      {/* tono frío y viñeta mientras está triste */}
      <AbsoluteFill style={{ background: 'rgba(60,80,140,0.28)', opacity: triste, mixBlendMode: 'multiply' }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, transparent ${55 - triste * 20}%, rgba(0,0,0,${0.3 + triste * 0.35}) 100%)` }} />
      {/* luz cálida al volver */}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 45% 60%, rgba(255,200,130,0.3), transparent 60%)', opacity: interpolate(t, [T.beso, T.beso + 0.6], [0, 1], clamp) }} />
      {t >= T.beso && (
        <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center', transform: `scale(${texto})` }}>
          <div style={{ background: 'rgba(255,255,255,0.95)', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 58, padding: '24px 36px', borderRadius: 26, textAlign: 'center', lineHeight: 1.2, boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}>
            Siempre hay tiempo para las cosas importantes.
          </div>
        </div>
      )}
      <Audio src={staticFile('despedida/audio.wav')} />
    </AbsoluteFill>
  );
};
