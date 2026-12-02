import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Sala } from '../gatitos/Gatitos';
import { Spr } from './Modelos';

// "El paquete misterioso": sin diálogo, con texto fijo arriba, música de elevador y efectos (public/paquete/audio.wav).
export const PAQ_FPS = 30;
export const PAQ_FRAMES = Math.round(15 * PAQ_FPS);
const LINE = '#40171b';
const PISO = 1640;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const k = (t: number, ts: number[], vs: number[], e = Easing.inOut(Easing.sin)) => interpolate(t, ts, vs, { ...clamp, easing: e });
const pop = (lt: number, d = 0.25) => interpolate(lt, [0, d * 0.6, d], [0, 1.15, 1], clamp);
const aplasta = (lt: number) => {
  const sy = interpolate(lt, [0, 0.1, 0.22, 0.34], [0.84, 1.08, 0.97, 1], clamp);
  return { sy, sx: 1 / Math.sqrt(sy) };
};

const Caja: React.FC<{ x: number; y: number; w?: number; h?: number; rot?: number; s?: number }> = ({ x, y, w = 190, h = 150, rot = 0, s = 1 }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h, background: '#C98F55', borderRadius: 10, border: `6px solid ${LINE}`, boxShadow: 'inset 0 -14px 0 rgba(0,0,0,0.12)', transform: `rotate(${rot}deg) scale(${s})`, transformOrigin: '50% 100%' }}>
    <div style={{ position: 'absolute', left: w / 2 - 22, top: 0, width: 44, height: '100%', background: '#e8c38f' }} />
  </div>
);
const Regalo: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <div style={{ position: 'absolute', left: x - 90, top: y - 170, width: 180, height: 170, transform: `rotate(${rot}deg) scale(${s})`, transformOrigin: '50% 100%' }}>
    <div style={{ position: 'absolute', left: 0, top: 40, width: 180, height: 130, background: '#e8132b', borderRadius: 12, border: `6px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: -8, top: 20, width: 196, height: 40, background: '#ff3b52', borderRadius: 10, border: `6px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 72, top: 20, width: 36, height: 150, background: '#FFD400', borderLeft: `5px solid ${LINE}`, borderRight: `5px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 40, top: -14, fontSize: 80, lineHeight: 1 }}>🎀</div>
  </div>
);
const Emoji: React.FC<{ e: string; x: number; y: number; s?: number; rot?: number; size?: number; op?: number }> = ({ e, x, y, s = 1, rot = 0, size = 120, op = 1 }) => (
  <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, fontSize: size, lineHeight: 1, transform: `scale(${s}) rotate(${rot}deg)`, opacity: op }}>{e}</div>
);
const Puerta: React.FC = () => (
  <div style={{ position: 'absolute', left: -40, top: 820, width: 300, height: 820, background: '#8B5A3C', border: `10px solid ${LINE}`, borderRadius: '18px 18px 0 0' }}>
    <div style={{ position: 'absolute', right: 30, top: 420, width: 34, height: 34, borderRadius: '50%', background: '#FFD400', border: `5px solid ${LINE}` }} />
  </div>
);

// torre de cajas que aparece detrás de Laika (posiciones y momento en que aparece cada una)
const TORRE = [
  { x: 270, y: PISO, t: 6.4, r: -3 },
  { x: 580, y: PISO, t: 6.75, r: 4 },
  { x: 430, y: PISO - 150, t: 7.05, r: 2 },
  { x: 340, y: PISO - 300, t: 7.3, r: -5 },
  { x: 520, y: PISO - 300, t: 7.5, r: 5 },
  { x: 430, y: PISO - 450, t: 7.7, r: -2 },
  { x: 430, y: PISO - 600, t: 7.9, r: 3 },
  { x: 430, y: PISO - 750, t: 8.05, r: -4 },
];

export const PaqueteMisterioso: React.FC = () => {
  const t = useCurrentFrame() / PAQ_FPS;
  const resp = 1 + Math.sin(t * 3) * 0.012;
  const els: React.ReactNode[] = [];
  let regalo: React.ReactNode = null;

  /* ---------- 1. Timbre y paquete ---------- */
  if (t < 2.6) {
    if (t < 1.4) els.push(<Emoji key="bell" e="🔔" x={160} y={760} s={pop(t)} rot={Math.sin(t * 40) * 18} size={130} />);
    const bx = k(t, [0.3, 0.9], [60, 330], Easing.out(Easing.back(1.5)));
    const enManos = t > 2.0;
    const by = enManos ? k(t, [2.0, 2.2], [PISO, PISO - 230], Easing.out(Easing.quad)) : PISO;
    if (!enManos) els.push(<Caja key="paq" x={bx} y={by} />);
    // Laika llega corriendo y lo agarra
    if (t > 0.8) {
      if (t < 2.0) {
        const x = k(t, [0.8, 1.9], [1350, 470], Easing.out(Easing.quad));
        const f = Math.floor(t * 8) % 2 ? 'laika-perfil/corre' : 'laika-perfil/camina';
        els.push(<Spr key="laika" src={f} x={x} y={PISO - Math.abs(Math.sin(t * 12)) * 26} h={440} rot={Math.sin(t * 20) * 3} />);
        if (t > 1.0) els.push(<Emoji key="ojos" e="😍" x={x + 40} y={1000} size={90} s={pop(t - 1.0)} />);
      } else {
        const a = aplasta(t - 2.0);
        els.push(<Spr key="laika" src="laika-perfil/celebra" x={430} y={PISO} h={540} sx={a.sx} sy={a.sy} rot={Math.sin(t * 10) * 3} />);
        els.push(<Caja key="paq" x={430} y={by} w={170} h={135} rot={Math.sin(t * 10) * 4} />);
        [0, 1, 2].forEach((i) => els.push(<Emoji key={`sp${i}`} e="✨" x={300 + i * 130} y={1020 - ((t * 2 + i * 0.3) % 1) * 120} size={70} op={1 - ((t * 2 + i * 0.3) % 1)} />));
      }
    }
  }

  /* ---------- 2. Llega Argos: Laika esconde el paquete ---------- */
  if (t >= 2.6) {
    // pila / torre detrás de Laika (se dibuja antes que ella)
    const cae = t > 8.4;
    const tamb = interpolate(t, [8.05, 8.4], [0, 1], clamp);
    if (!cae) {
      els.push(<Caja key="escondida" x={430} y={PISO - 40} w={170} h={135} rot={-6} />);
      TORRE.forEach((c, i) => {
        if (t < c.t) return;
        const w = Math.sin(t * 14 + i) * 7 * tamb * (1 + (PISO - c.y) / 300);
        els.push(<Caja key={`t${i}`} x={c.x + w * 2} y={c.y} rot={c.r + w} s={pop(t - c.t, 0.2)} />);
      });
    }
    // Laika: inocente; se estira y se mueve para tapar
    const lx = k(t, [4.6, 5.0, 5.4], [430, 470, 430]) + k(t, [5.6, 6.0, 6.3], [0, 30, 0]);
    const lsy = k(t, [5.5, 5.8, 6.2], [1, 1.14, 1]);
    const lrot = k(t, [4.6, 5.0, 5.4], [0, 6, 0]);
    const salida = t > 10.2;
    if (!cae || salida) {
      const src = salida ? (t < 11 ? 'laika-perfil/celebra' : 'laika-perfil/saluda') : 'laika-perfil/pensando';
      const a = aplasta(salida ? t - 10.2 : t - 2.75);
      els.push(<Spr key="laika" src={src} x={salida ? 400 : lx} y={PISO} h={530} sx={a.sx} sy={a.sy * lsy * resp} rot={lrot + (salida ? Math.sin(t * 8) * 3 : 0)} />);
    }
    if (!cae && t > 2.8) {
      // notitas de "aquí no pasa nada" y sudor cuando crece la torre
      [0, 1].forEach((i) => {
        const p = ((t * 0.9 + i * 0.5) % 1);
        els.push(<Emoji key={`n${i}`} e={i ? '🎶' : '🎵'} x={560 + p * 60} y={980 - p * 160} size={80} op={(1 - p) * (t < 6.3 ? 1 : 0)} />);
      });
      if (t > 6.5) els.push(<Emoji key="sudor" e="💦" x={570} y={1040 + ((t * 2) % 1) * 40} size={90} s={pop(t - 6.5)} />);
    }
    // cajas cayendo y apiladas encima de Laika
    if (cae) {
      TORRE.forEach((c, i) => {
        const lt = t - 8.4 - i * 0.05;
        const destino = { x: 250 + (i % 4) * 120, y: PISO - Math.floor(i / 4) * 130 };
        const p = Math.min(1, Math.max(0, lt / 0.55));
        const x = c.x + (destino.x - c.x) * p;
        const y = c.y + (destino.y - c.y) * Easing.in(Easing.quad)(p);
        const r = c.r + p * (i % 2 ? 80 : -70) + (p === 1 ? Math.sin((lt - 0.55) * 20) * 4 * Math.exp(-(lt - 0.55) * 6) : 0);
        if (!salida || i > 2) els.push(<Caja key={`c${i}`} x={x} y={y} rot={r} />);
      });
      if (!salida) {
        // solo se asoma su cabecita asustada
        els.push(<Spr key="cabeza" src="modelos/laika/asustada" x={430} y={PISO - 250 + k(t, [8.9, 9.1], [200, 0])} h={230} rot={Math.sin(t * 30) * 3} />);
        if (t > 9.0) els.push(<Emoji key="mareo" e="💫" x={430} y={PISO - 520} size={100} s={pop(t - 9.0)} rot={t * 120} />);
      }
    }
    if (salida) {
      const gx = k(t, [10.6, 11.2], [400, 590], Easing.out(Easing.back(1.4)));
      const gy = k(t, [10.2, 10.5, 10.9], [PISO, PISO - 300, PISO - 110], Easing.out(Easing.quad));
      regalo = <Regalo x={gx} y={gy} s={pop(t - 10.2, 0.3)} rot={Math.sin(t * 6) * 4} />;
    }

    /* ---------- Argos ---------- */
    let aSrc = 'argos-perfil/correr1';
    let ax = 830, ay = PISO, ah = 560, arot = 0, asx = 1, asy = 1;
    if (t < 3.4) {
      ax = k(t, [2.6, 3.4], [1350, 820], Easing.out(Easing.quad));
      aSrc = Math.floor(t * 8) % 2 ? 'argos-perfil/correr1' : 'argos-perfil/correr2';
      ah = 400;
      ay = PISO - Math.abs(Math.sin(t * 12)) * 24;
    } else if (t < 8.4) {
      aSrc = t < 4.6 ? 'argos-hoja/sorprendido' : 'argos-hoja/enojado';
      if (t > 6.4) aSrc = 'argos-hoja/sorprendido';
      const a = aplasta(t - 3.4);
      asx = a.sx; asy = a.sy * resp;
      // se asoma de lado y luego brinca para ver por arriba
      ax = k(t, [4.6, 5.0, 5.4], [830, 730, 830]);
      arot = k(t, [4.6, 5.0, 5.4], [0, -14, 0]);
      ay = PISO + k(t, [5.5, 5.75, 6.0], [0, -180, 0], Easing.out(Easing.quad));
      if (t > 6.4) ax = 830 + Math.sin(t * 50) * 4;
    } else if (t < 10.8) {
      aSrc = t < 9.2 ? 'argos-hoja/sorprendido' : 'argos-hoja/enojado';
      ax = 830 + (t < 9.2 ? Math.sin(t * 60) * 5 : 0);
      const a = aplasta(t - (t < 9.2 ? 8.4 : 9.2));
      asx = a.sx; asy = a.sy;
    } else {
      aSrc = 'argos-perfil/enamorado';
      const a = aplasta(t - 10.8);
      asx = a.sx; asy = a.sy;
      ay = PISO - Math.abs(Math.sin((t - 10.8) * 7)) * 30;
      ah = 580;
    }
    els.push(<Spr key="argos" src={aSrc} x={ax} y={ay} h={ah} sx={asx} sy={asy} rot={arot} />);
    if (t > 3.5 && t < 4.6) els.push(<Emoji key="q" e="❓" x={900} y={880} s={pop(t - 3.5)} rot={Math.sin(t * 6) * 10} size={140} />);
    if (t > 5.0 && t < 6.3) els.push(<Emoji key="q2" e="🧐" x={930} y={900} s={pop(t - 5.0)} size={110} />);
    if (t > 6.5 && t < 8.4) els.push(<Emoji key="w" e="😳" x={950} y={900} s={pop(t - 6.5)} size={110} />);
    if (t > 9.2 && t < 10.8) els.push(<Emoji key="enojo" e="💢" x={960} y={880} s={1 + Math.abs(Math.sin(t * 10)) * 0.2} size={130} />);
    if (t > 10.9) {
      Array.from({ length: 10 }).forEach((_, i) => {
        const p = ((t - 10.9) * 0.8 + i / 10) % 1;
        const ang = -Math.PI / 2 + (i / 10 - 0.5) * 2.4;
        els.push(<Emoji key={`h${i}`} e={['💗', '💖', '❤️', '💕'][i % 4]} x={760 + Math.cos(ang) * p * 380} y={1180 + Math.sin(ang) * p * 380 - p * 100} size={70 + (i % 3) * 16} op={1 - p} />);
      });
    }
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      <Sala t={t} />
      <Puerta />
      {els}
      {regalo}
      {/* texto fijo arriba; cambia cuando aparece el regalo */}
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center', transform: `scale(${t >= 10.2 ? interpolate(t, [10.2, 10.35, 10.5], [0.6, 1.08, 1], clamp) : 1})` }}>
        <div style={{ background: t >= 10.2 ? '#ffe3ef' : 'white', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 58, padding: '24px 36px', borderRadius: 26, textAlign: 'center', lineHeight: 1.18, boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
          {t < 10.2 ? 'Cuando tu amorcito compra muchas cosas con tu tarjeta 💳😰' : 'Pero también te compró algo a ti 🥹💕'}
        </div>
      </div>
      <Audio src={staticFile('paquete/audio.wav')} />
    </AbsoluteFill>
  );
};
