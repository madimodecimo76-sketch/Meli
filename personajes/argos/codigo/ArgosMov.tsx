import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

// Argos en movimiento con las poses y secuencias de sus hojas de personaje (recortes tal cual)
export const MOV_FPS = 30;
const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const H: Record<string, number> = {
  correr1: 267, correr2: 252, correr3: 216, sentado: 375, salto1: 321, salto2: 300, dormir: 258, saluda: 591, celebra: 612, rueda: 429, frente: 612,
};
// tamaño en pantalla relativo a la hoja original (las de la hoja 9 están a otra escala)
const ESC: Record<string, number> = { saluda: 1.05, celebra: 1.05, frente: 1.0, rueda: 0.8 };
const BASE = 2.0;
const PISO = 1480;

const Sprite: React.FC<{ n: string; x: number; dy?: number; rot?: number; sx?: number; sy?: number; flip?: boolean; centro?: boolean }> = ({ n, x, dy = 0, rot = 0, sx = 1, sy = 1, flip, centro }) => {
  const h = H[n] * BASE * (ESC[n] ?? 1) * (n.startsWith('correr') || n.startsWith('salto') || n === 'sentado' || n === 'dormir' ? 1.45 : 1);
  return (
    <div style={{ position: 'absolute', left: x, top: PISO - h + dy, height: h, transform: `translateX(-50%) scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: centro ? '50% 50%' : '50% 100%' }}>
      <Img src={staticFile(`argos-perfil/${n}.png`)} style={{ height: '100%' }} />
    </div>
  );
};
const Sombra: React.FC<{ x: number; w?: number; k?: number }> = ({ x, w = 420, k = 1 }) => (
  <div style={{ position: 'absolute', left: x - (w * k) / 2, top: PISO - 20, width: w * k, height: 40, borderRadius: '50%', background: 'rgba(90,50,20,0.16)' }} />
);
const aplasta = (lt: number) => {
  const sy = interpolate(lt, [0, 0.1, 0.24, 0.38], [0.78, 1.1, 0.95, 1], clamp);
  return { sy, sx: 1 / Math.sqrt(sy) };
};

export const MOV_FRAMES = Math.round(11.6 * MOV_FPS);

export const ArgosMov: React.FC = () => {
  const t = useCurrentFrame() / MOV_FPS;
  let el: React.ReactNode = null;
  if (t < 2.6) {
    // corre de izquierda a derecha con su ciclo de 3 cuadros
    const f = ['correr1', 'correr2'][Math.floor(t * 8) % 2];
    const x = interpolate(t, [0, 2.4], [-250, 560], { ...clamp, easing: Easing.out(Easing.quad) });
    const dy = -Math.abs(Math.sin(t * Math.PI * 5)) * 24;
    el = (
      <>
        {[0, 1, 2].map((k) => {
          const p = ((t + k * 0.2) % 0.6) / 0.6;
          return t < 2.3 ? <div key={k} style={{ position: 'absolute', left: x - 330 - p * 90, top: PISO - 70 - p * 30, width: 60 + p * 50, height: 44 + p * 24, borderRadius: '50%', background: '#EBD7BC', border: `4px solid ${LINE}`, opacity: 0.9 - p }} /> : null;
        })}
        <Sombra x={x} />
        <Sprite n={f} x={x} dy={dy} flip />
      </>
    );
  } else if (t < 3.7) {
    const lt = t - 2.6;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={560} w={380} />
        <Sprite n="sentado" x={560} sx={a.sx} sy={a.sy * (1 + Math.sin(t * 3) * 0.01)} />
      </>
    );
  } else if (t < 5.4) {
    // saluda y festeja (alterna dos cuadros)
    const lt = t - 3.7;
    const f = Math.floor(lt / 0.28) % 2 ? 'celebra' : 'saluda';
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={560} w={340} />
        <Sprite n={f} x={560} sx={a.sx} sy={a.sy} dy={-Math.abs(Math.sin(lt * 11)) * 26} rot={Math.sin(lt * 11) * 2} />
      </>
    );
  } else if (t < 6.9) {
    // salto: se impulsa y vuela en arco
    const lt = t - 5.4;
    const p = Math.min(1, lt / 1.3);
    const x = interpolate(p, [0, 1], [420, 760]);
    const dy = -Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.15) / 0.85))) * 380;
    const f = p < 0.15 ? 'salto1' : 'salto2';
    el = (
      <>
        <Sombra x={x} k={1 + dy / 700} />
        <Sprite n={f} x={x} dy={dy} flip rot={p < 0.15 ? 0 : interpolate(p, [0.15, 1], [8, -10])} />
      </>
    );
  } else if (t < 8.6) {
    // rueda por el piso
    const lt = t - 6.9;
    const x = interpolate(lt, [0, 1.7], [760, 380], clamp);
    el = (
      <>
        <Sombra x={x} w={460} />
        <Sprite n="rueda" x={x} centro rot={interpolate(lt, [0, 1.7], [0, -360], clamp)} dy={10} />
      </>
    );
  } else if (t < 10.6) {
    const lt = t - 8.6;
    const a = aplasta(lt);
    el = (
      <>
        <AbsoluteFill style={{ background: 'rgba(40,40,110,0.16)' }} />
        <Sombra x={480} w={560} />
        <Sprite n="dormir" x={480} sx={a.sx} sy={a.sy * (1 + Math.sin(t * 2.2) * 0.03)} />
        {[0, 1, 2].map((k) => {
          const p = ((lt + k * 0.6) % 1.8) / 1.8;
          return <div key={k} style={{ position: 'absolute', left: 700 + p * 110, top: 980 - p * 260, fontFamily: FONT, fontWeight: 900, fontSize: 64 + k * 14, color: '#5aa7d8', WebkitTextStroke: `6px ${LINE}`, paintOrder: 'stroke fill', opacity: 1 - p }}>z</div>;
        })}
      </>
    );
  } else {
    const lt = t - 10.6;
    const a = aplasta(lt);
    el = (
      <>
        <Sombra x={540} w={360} />
        <Sprite n="frente" x={540} sx={a.sx} sy={a.sy} />
        <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#fff', WebkitTextStroke: `16px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${interpolate(lt, [0, 0.25], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) })})` }}>
          Argos 🐾
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#FFF7EE 0%,#FFEBD6 74%,#F8D9B6 74%,#F1CC9F 100%)' }}>
      {Array.from({ length: 12 }, (_, k) => (
        <div key={k} style={{ position: 'absolute', left: (k * 233) % 1000, top: 140 + ((k * 389) % 1050), fontSize: 60, opacity: 0.08 }}>🐾</div>
      ))}
      {el}
      <Audio src={staticFile('argos-perfil/musica.wav')} />
    </AbsoluteFill>
  );
};
