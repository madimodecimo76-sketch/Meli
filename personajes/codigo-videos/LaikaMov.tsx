import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

// Laika en movimiento con las poses recortadas tal cual de su hoja oficial (public/laika-perfil)
export const LAIKA_FPS = 30;
const FONT = 'Montserrat, sans-serif';
const LINE = '#4a2418';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const H: Record<string, number> = {
  frente: 720, sentada: 558, camina: 456, corre: 429, saluda: 558, celebra: 588, pensando: 582, rasca: 474, estira: 414, acurrucada: 372,
};
// la fila de vistas (frente) está dibujada más grande en la hoja
const ESC: Record<string, number> = { frente: 0.8 };
const BASE = 1.45;
const PISO = 1480;

const Sprite: React.FC<{ n: string; x: number; dy?: number; rot?: number; sx?: number; sy?: number; flip?: boolean }> = ({ n, x, dy = 0, rot = 0, sx = 1, sy = 1, flip }) => {
  const h = H[n] * BASE * (ESC[n] ?? 1);
  return (
    <div style={{ position: 'absolute', left: x, top: PISO - h + dy, height: h, transform: `translateX(-50%) scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: '50% 100%' }}>
      <Img src={staticFile(`laika-perfil/${n}.png`)} style={{ height: '100%' }} />
    </div>
  );
};
const Sombra: React.FC<{ x: number; w?: number; k?: number }> = ({ x, w = 420, k = 1 }) => (
  <div style={{ position: 'absolute', left: x - (w * k) / 2, top: PISO - 20, width: w * k, height: 40, borderRadius: '50%', background: 'rgba(120,50,70,0.15)' }} />
);
const aplasta = (lt: number) => {
  const sy = interpolate(lt, [0, 0.1, 0.24, 0.38], [0.8, 1.08, 0.96, 1], clamp);
  return { sy, sx: 1 / Math.sqrt(sy) };
};
const Texto: React.FC<{ s: string; x: number; y: number; size?: number; color?: string; op?: number }> = ({ s, x, y, size = 120, color = '#ff7fb0', op = 1 }) => (
  <div style={{ position: 'absolute', left: x, top: y, fontFamily: FONT, fontWeight: 900, fontSize: size, color, WebkitTextStroke: `8px ${LINE}`, paintOrder: 'stroke fill', opacity: op }}>{s}</div>
);

export const LAIKA_FRAMES = Math.round(12 * LAIKA_FPS);

export const LaikaMov: React.FC = () => {
  const t = useCurrentFrame() / LAIKA_FPS;
  let el: React.ReactNode = null;
  if (t < 2.4) {
    // corre de izquierda a derecha (alterna correr / pasito)
    const f = ['corre', 'camina'][Math.floor(t * 7) % 2];
    const x = interpolate(t, [0, 2.2], [-260, 540], { ...clamp, easing: Easing.out(Easing.quad) });
    const dy = -Math.abs(Math.sin(t * Math.PI * 3.5)) * 30;
    el = (
      <>
        {[0, 1, 2].map((k) => {
          const p = ((t + k * 0.2) % 0.6) / 0.6;
          return t < 2.1 ? <div key={k} style={{ position: 'absolute', left: x - 300 - p * 90, top: PISO - 70 - p * 30, width: 60 + p * 50, height: 44 + p * 24, borderRadius: '50%', background: '#F3DCC6', border: `4px solid ${LINE}`, opacity: 0.9 - p }} /> : null;
        })}
        <Sombra x={x} />
        <Sprite n={f} x={x} dy={dy} rot={Math.sin(t * 22) * 2} flip />
      </>
    );
  } else if (t < 3.6) {
    const lt = t - 2.4;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={400} />
        <Sprite n="sentada" x={540} sx={a.sx} sy={a.sy * (1 + Math.sin(t * 3) * 0.012)} rot={Math.sin(lt * 4) * 2} />
      </>
    );
  } else if (t < 5.2) {
    // saluda y festeja
    const lt = t - 3.6;
    const f = Math.floor(lt / 0.3) % 2 ? 'celebra' : 'saluda';
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={360} />
        <Sprite n={f} x={540} sx={a.sx} sy={a.sy} dy={-Math.abs(Math.sin(lt * 10.5)) * 28} rot={Math.sin(lt * 10.5) * 2.5} />
        {[0, 1, 2, 3].map((k) => {
          const p = ((lt + k * 0.4) % 1.6) / 1.6;
          return <Texto key={k} s="♥" x={300 + k * 150 + Math.sin(p * 6 + k) * 30} y={560 - p * 320} size={70 + (k % 2) * 30} op={1 - p} />;
        })}
      </>
    );
  } else if (t < 6.4) {
    const lt = t - 5.2;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={360} />
        <Sprite n="pensando" x={540} sx={a.sx} sy={a.sy} rot={interpolate(lt, [0, 0.4, 1.2], [0, -4, -4], clamp)} />
        <Texto s="?" x={720} y={interpolate(lt, [0.2, 0.5], [720, 640], clamp)} size={170} color="#7fd3e0" op={interpolate(lt, [0.2, 0.35], [0, 1], clamp)} />
      </>
    );
  } else if (t < 7.6) {
    // se rasca la oreja
    const lt = t - 6.4;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={340} />
        <Sprite n="rasca" x={540} sx={a.sx} sy={a.sy} rot={Math.sin(lt * 40) * 2.5} dy={-Math.abs(Math.sin(lt * 40)) * 6} />
      </>
    );
  } else if (t < 8.8) {
    // se estira
    const lt = t - 7.6;
    const s = interpolate(lt, [0, 0.4, 0.9, 1.2], [1, 1.08, 1.08, 1], clamp);
    el = (
      <>
        <Sombra x={540} w={480} />
        <Sprite n="estira" x={540} sx={s} sy={1 / s} />
      </>
    );
  } else if (t < 10.6) {
    const lt = t - 8.8;
    const a = aplasta(lt);
    el = (
      <>
        <AbsoluteFill style={{ background: 'rgba(60,40,120,0.16)' }} />
        <Sombra x={500} w={560} />
        <Sprite n="acurrucada" x={500} sx={a.sx} sy={a.sy * (1 + Math.sin(t * 2.2) * 0.03)} />
        {[0, 1, 2].map((k) => {
          const p = ((lt + k * 0.6) % 1.8) / 1.8;
          return <Texto key={k} s="z" x={700 + p * 110} y={1080 - p * 260} size={64 + k * 14} color="#8fb8ff" op={1 - p} />;
        })}
      </>
    );
  } else {
    const lt = t - 10.6;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={380} />
        <Sprite n="frente" x={540} sx={a.sx} sy={a.sy} rot={Math.sin(lt * 5) * 1.5} />
        <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#fff', WebkitTextStroke: `16px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${interpolate(lt, [0, 0.25], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) })})` }}>
          Laika 🎀
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#FFF4F7 0%,#FFE3EC 74%,#F9CFDC 74%,#F2BCCD 100%)' }}>
      {Array.from({ length: 12 }, (_, k) => (
        <div key={k} style={{ position: 'absolute', left: (k * 233) % 1000, top: 140 + ((k * 389) % 1050), fontSize: 60, opacity: 0.1 }}>{k % 2 ? '🐾' : '💗'}</div>
      ))}
      {el}
      <Audio src={staticFile('laika-perfil/musica.wav')} />
    </AbsoluteFill>
  );
};
