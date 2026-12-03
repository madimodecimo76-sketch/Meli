import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from './Modelos';
import { Mundo, Texto, camara } from './Momentos';

// Dos historias en la ciudad: "Yo llegando a mi lugar seguro" y "¿Por qué corres, si ya estamos juntos?"
const FPS = 30;
const LINE = '#3a1f14';
const PISO = 1600;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* -------- fondos que se desplazan (paralaje): off = cuánto ha avanzado la cámara -------- */
const Calle: React.FC<{ off: number; t: number; tarde?: boolean }> = ({ off, t, tarde }) => (
  <>
    <AbsoluteFill style={{ background: tarde ? 'linear-gradient(180deg,#ff9e7a 0%,#ffd29e 55%,#9aa7c7 80%)' : 'linear-gradient(180deg,#8fd0ff 0%,#dff3ff 70%)' }} />
    {/* edificios lejanos */}
    {Array.from({ length: 9 }, (_, i) => {
      const x = mod(i * 260 - off * 0.25, 2340) - 300;
      const h = 500 + ((i * 137) % 300);
      return <div key={`l${i}`} style={{ position: 'absolute', left: x, top: PISO - 120 - h, width: 230, height: h, background: tarde ? '#b48aa8' : '#a9c2dc', opacity: 0.8 }} />;
    })}
    {/* edificios cercanos con ventanas */}
    {Array.from({ length: 7 }, (_, i) => {
      const x = mod(i * 360 - off * 0.6, 2520) - 400;
      const h = 380 + ((i * 211) % 340);
      const c = ['#e9a070', '#7fb0de', '#e5c37a', '#c77d8e', '#8cc79a', '#b49ad6', '#e88b6a'][i];
      return (
        <div key={`c${i}`} style={{ position: 'absolute', left: x, top: PISO - 60 - h, width: 320, height: h, background: c, border: `7px solid ${LINE}` }}>
          {Array.from({ length: Math.floor(h / 110) * 3 }, (_, j) => <div key={j} style={{ position: 'absolute', left: 30 + (j % 3) * 95, top: 30 + Math.floor(j / 3) * 110, width: 60, height: 70, background: tarde && (i + j) % 3 === 0 ? '#ffe6a0' : '#dff1ff', border: `5px solid ${LINE}`, borderRadius: 6 }} />)}
        </div>
      );
    })}
    {/* banqueta y calle */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: PISO - 60, height: 120, background: '#d7d2cb', borderTop: `7px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: PISO + 60, height: 400, background: '#6b6b74' }} />
    {Array.from({ length: 8 }, (_, i) => <div key={`r${i}`} style={{ position: 'absolute', left: mod(i * 300 - off, 2400) - 300, top: PISO + 180, width: 140, height: 18, background: '#fff', borderRadius: 9 }} />)}
    {/* postes y arbolitos en primer plano */}
    {Array.from({ length: 4 }, (_, i) => {
      const x = mod(i * 620 - off * 1.0, 2480) - 300;
      return (
        <React.Fragment key={`p${i}`}>
          <div style={{ position: 'absolute', left: x, top: PISO - 620, width: 22, height: 600, background: '#45474f', border: `5px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: x - 30, top: PISO - 660, width: 82, height: 44, borderRadius: '40px 40px 10px 10px', background: '#45474f', border: `5px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: x - 22, top: PISO - 625, width: 66, height: 30, borderRadius: '50%', background: tarde ? '#ffe9a8' : '#f3f3f3', boxShadow: tarde ? '0 0 40px 20px rgba(255,230,160,0.6)' : undefined }} />
          <div style={{ position: 'absolute', left: x + 260, top: PISO - 330, width: 200, height: 200, borderRadius: '50%', background: '#4fae5a', border: `6px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: x + 345, top: PISO - 150, width: 30, height: 100, background: '#7a4a2a', border: `5px solid ${LINE}` }} />
        </React.Fragment>
      );
    })}
  </>
);
const Pasillo: React.FC<{ off: number }> = ({ off }) => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#fff4ea 0%,#f3e2d4 70%,#e8d3c0 70%)' }} />
    {Array.from({ length: 6 }, (_, i) => {
      const x = mod(i * 420 - off * 0.9, 2520) - 400;
      const c = ['#ff7a9a', '#5fb3ff', '#ffd23b', '#7cd992', '#c49aff', '#ff9e5e'][i];
      return (
        <div key={i} style={{ position: 'absolute', left: x, top: 820, width: 380, height: 640 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 90, background: `repeating-linear-gradient(90deg, ${c} 0 48px, #fff 48px 96px)`, border: `6px solid ${LINE}`, borderRadius: '0 0 30px 30px' }} />
          <div style={{ position: 'absolute', left: 20, top: 120, right: 20, bottom: 0, background: '#dff1ff', border: `7px solid ${LINE}` }}>
            <div style={{ position: 'absolute', left: 40, bottom: 30, fontSize: 110 }}>{['👗', '🧸', '🎁', '👟', '🎀', '📚'][i]}</div>
          </div>
        </div>
      );
    })}
    {Array.from({ length: 12 }, (_, i) => <div key={`f${i}`} style={{ position: 'absolute', left: mod(i * 200 - off * 1.0, 2400) - 200, top: PISO - 120, width: 196, height: 600, background: i % 2 ? '#e0cbb6' : '#d6bfa8', borderLeft: `3px solid rgba(0,0,0,0.08)` }} />)}
  </>
);
const Parque: React.FC<{ off: number; t: number }> = ({ off, t }) => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#ffc9a0 0%,#ffe9c9 55%,#9fd88a 72%,#7cc66e 100%)' }} />
    <div style={{ position: 'absolute', left: 820, top: 300, width: 160, height: 160, borderRadius: '50%', background: '#FFE14D', boxShadow: '0 0 90px 50px rgba(255,225,77,0.5)' }} />
    {Array.from({ length: 5 }, (_, i) => {
      const x = mod(i * 520 - off * 0.7, 2600) - 300;
      return (
        <React.Fragment key={i}>
          <div style={{ position: 'absolute', left: x + 140, top: PISO - 520, width: 60, height: 500, background: '#7a4a2a', border: `6px solid ${LINE}`, borderRadius: 14 }} />
          <div style={{ position: 'absolute', left: x - 40, top: PISO - 900, width: 420, height: 440, borderRadius: '50%', background: i % 2 ? '#5bbd62' : '#f7b6cf', border: `7px solid ${LINE}` }} />
        </React.Fragment>
      );
    })}
    <div style={{ position: 'absolute', left: -50, right: -50, top: PISO - 40, height: 160, borderRadius: '50%', background: '#e8d3a8', border: `6px solid ${LINE}` }} />
    {Array.from({ length: 14 }, (_, i) => <div key={`fl${i}`} style={{ position: 'absolute', left: mod(i * 170 - off, 2380) - 200, top: PISO + 110 + (i % 3) * 30, fontSize: 60 }}>{['🌷', '🌼', '🌸'][i % 3]}</div>)}
    {Array.from({ length: 4 }, (_, i) => <div key={`b${i}`} style={{ position: 'absolute', left: 200 + i * 230 + Math.sin(t * 2 + i) * 60, top: 900 + Math.sin(t * 3 + i * 2) * 80, fontSize: 56 }}>🦋</div>)}
  </>
);
const Polvo: React.FC<{ x: number; t: number; dir?: number }> = ({ x, t, dir = -1 }) => (
  <>
    {[0, 1, 2].map((i) => {
      const p = ((t + i * 0.15) % 0.45) / 0.45;
      return <div key={i} style={{ position: 'absolute', left: x + dir * (120 + p * 120), top: PISO - 70 - p * 40, width: 50 + p * 40, height: 36 + p * 20, borderRadius: '50%', background: '#efe4d4', border: `4px solid ${LINE}`, opacity: 0.85 - p }} />;
    })}
  </>
);
const Velocidad: React.FC<{ t: number; op: number }> = ({ t, op }) =>
  op < 0.02 ? null : (
    <>
      {Array.from({ length: 8 }, (_, i) => <div key={i} style={{ position: 'absolute', left: mod(1200 - t * 2600 - i * 300, 1500) - 200, top: 700 + i * 110, width: 260, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.7)', opacity: op }} />)}
    </>
  );
const Flash: React.FC<{ t: number; momentos: number[] }> = ({ t, momentos }) => {
  const f = Math.max(0, ...momentos.map((m) => interpolate(t, [m, m + 0.05, m + 0.3], [0, 0.7, 0], clamp)));
  return f > 0 ? <AbsoluteFill style={{ background: '#fff', opacity: f }} /> : null;
};

/* ======================= YO LLEGANDO A MI LUGAR SEGURO ======================= */
export const LUG_DUR = 14;
const L = { edificio: 4.0, elevador: 5.2, abre: 8.5, casa: 8.9, acuesta: 10.0 };
export const LugarSeguro: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  let escena: React.ReactNode;
  if (t < L.elevador) {
    // corre por la ciudad; la cámara lo sigue y la ciudad pasa
    const frena = t > L.edificio ? interpolate(t, [L.edificio, L.edificio + 0.6], [1, 0], clamp) : 1;
    const off = t < L.edificio ? t * 950 : L.edificio * 950 + (1 - (1 - Math.min(1, (t - L.edificio) / 0.6)) ** 2) * 0.6 * 950 * 0.5;
    const doorX = 540 + (L.edificio * 950 + 0.6 * 950 * 0.5) - off; // la puerta queda justo donde se detiene
    const entra = interpolate(t, [L.edificio + 0.6, L.edificio + 1.1], [0, 1], clamp);
    const f = Math.floor(t * 9) % 2 ? 'argos-perfil/correr1' : 'argos-perfil/correr2';
    escena = (
      <AbsoluteFill style={{ transform: `scale(${1.05 + Math.sin(t * 2) * 0.01})` }}>
        <Calle off={off} t={t} tarde />
        <div style={{ position: 'absolute', left: doorX - 200, top: PISO - 760, width: 400, height: 700, background: '#c77d8e', border: `8px solid ${LINE}` }}>
          <div style={{ position: 'absolute', left: 90, bottom: 0, width: 220, height: 340, background: 'linear-gradient(180deg,#bfe6ff,#fff7d6)', border: `7px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: 60, top: 60, right: 60, height: 80, background: '#fff', border: `5px solid ${LINE}`, borderRadius: 12, fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: LINE }}>🏠 Casa</div>
        </div>
        {frena > 0.1 && <Polvo x={520} t={t} />}
        <div style={{ opacity: 1 - entra, transform: `scale(${1 - entra * 0.25})`, transformOrigin: `${540}px ${PISO}px` }}>
          <Spr src={frena > 0.05 ? f : 'argos-hoja/de-pie'} x={520 + (1 - frena) * 20} y={PISO - Math.abs(Math.sin(t * 11)) * 30 * frena} h={frena > 0.05 ? 330 : 470} flip={frena > 0.05} rot={Math.sin(t * 22) * 2 * frena} />
        </div>
        <Velocidad t={t} op={frena * 0.8} />
      </AbsoluteFill>
    );
  } else if (t < L.casa) {
    // elevador: impaciente mientras suben los pisos
    const lt = t - L.elevador;
    const piso = Math.min(12, 1 + Math.floor(lt / 0.27));
    const puertas = Math.max(k(t, [L.elevador, L.elevador + 0.4], [1, 0]), k(t, [L.abre, L.abre + 0.35], [0, 1]));
    const tap = Math.abs(Math.sin(t * 14));
    escena = (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#c9ced8,#aeb5c2)' }}>
        <div style={{ position: 'absolute', left: 140, top: 560, width: 800, height: 1100, background: 'linear-gradient(90deg,#d9dde5,#eef1f6,#d9dde5)', border: `10px solid ${LINE}` }} />
        <div style={{ position: 'absolute', left: 390, top: 420, width: 300, height: 110, background: '#1b1b22', border: `8px solid ${LINE}`, borderRadius: 16, color: '#ff5a3c', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <span style={{ fontSize: 56 }}>▲</span>{piso}
        </div>
        <Spr src="argos-hoja/de-pie" x={540} y={1640 - tap * 10} h={700} rot={Math.sin(t * 14) * 3} />
        <div style={{ position: 'absolute', left: 720, top: 1000, fontSize: 90, opacity: interpolate(lt, [0.6, 0.9], [0, 1], clamp) }}>⏳</div>
        {/* puertas */}
        <div style={{ position: 'absolute', left: 150, top: 570, width: 390 * puertas, height: 1080, background: '#9aa3b2', borderRight: `6px solid ${LINE}` }} />
        <div style={{ position: 'absolute', right: 1080 - 930, top: 570, width: 390 * puertas, height: 1080, background: '#9aa3b2', borderLeft: `6px solid ${LINE}` }} />
      </AbsoluteFill>
    );
  } else {
    // llega a casa, se acuesta junto a Laika
    const c = camara([[L.casa, 540, 1000, 1.05], [L.acuesta, 560, 1080, 1.15], [LUG_DUR, 600, 1300, 1.7]], t);
    const salto = t < L.acuesta;
    const p = Math.min(1, Math.max(0, (t - L.casa) / (L.acuesta - L.casa)));
    const ax = 100 + p * 380, ay = 1330 - Math.sin(Math.PI * p) * 380;
    const resp = 1 + Math.sin(t * 1.8) * 0.025;
    escena = (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <Mundo c={c}>
          <AbsoluteFill style={{ background: 'linear-gradient(180deg,#3e3158 0%,#5c4670 78%,#4a3446 78%,#3d2a39 100%)' }} />
          <div style={{ position: 'absolute', left: 620, top: 420, width: 280, height: 360, background: 'linear-gradient(180deg,#14204a,#2b3a73)', border: '14px solid #e9e2f0', outline: `6px solid ${LINE}` }}>
            <div style={{ position: 'absolute', right: 30, top: 30, width: 70, height: 70, borderRadius: '50%', background: '#fdf3c8' }} />
          </div>
          <div style={{ position: 'absolute', left: 80, top: 640, width: 140, height: 400, background: 'radial-gradient(circle at 50% 20%, rgba(255,210,140,0.7), transparent 70%)' }} />
          <div style={{ position: 'absolute', left: 220, top: 1050, width: 760, height: 330, background: '#8a5a3c', borderRadius: '40px 40px 0 0', border: `8px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: 260, top: 1180, width: 680, height: 150, background: '#f3f3f8', borderRadius: 50, border: `7px solid ${LINE}` }} />
          <div style={{ position: 'absolute', left: 200, top: 1330, width: 800, height: 280, background: 'linear-gradient(180deg,#9cc5ea,#7fb0de)', borderRadius: 40, border: `8px solid ${LINE}` }} />
          <Spr src="laika-perfil/acurrucada" x={720} y={1350} h={300} sy={resp} />
          {salto ? <Spr src="argos-perfil/salto2" x={ax} y={ay} h={360} flip rot={interpolate(p, [0, 1], [10, -15])} /> : <Spr src="argos-perfil/dormir" x={470} y={1360} h={300} flip sy={resp} />}
          {!salto && Array.from({ length: 6 }, (_, i) => {
            const q = ((t - L.acuesta) * 0.5 + i / 6) % 1;
            return <div key={i} style={{ position: 'absolute', left: 560 + Math.sin(i * 2) * 80, top: 1180 - q * 260, fontSize: 40 + (i % 2) * 14, opacity: 1 - q }}>{i % 3 ? '💗' : '💤'}</div>;
          })}
        </Mundo>
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 60%, rgba(255,200,130,0.25), transparent 60%)' }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {escena}
      <Texto a="Yo llegando a mi lugar seguro 🏠💕" t={t} />
      <Audio src={staticFile('momentos/lugar.wav')} />
    </AbsoluteFill>
  );
};

/* ======================= ¿POR QUÉ CORRES, SI YA ESTAMOS JUNTOS? ======================= */
export const COR_DUR = 16;
const C = { pasillo: 2.6, frena: 5.0, laika: 5.4, argos: 7.4, parque: 9.2, para: 12.0 };
const FOTOS = [1.2, 2.1, 3.4, 4.3];
export const PorQueCorres: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  let escena: React.ReactNode;
  if (t < C.laika) {
    // corren: Argos con su helado casi jala a Laika, que intenta tomar fotos
    const frena = interpolate(t, [C.frena, C.laika], [1, 0], clamp);
    const off = t * 1100 * (0.5 + 0.5 * frena);
    const f = Math.floor(t * 10) % 2 ? 'argos-perfil/correr1' : 'argos-perfil/correr2';
    const bob = Math.abs(Math.sin(t * 12)) * 30 * frena;
    escena = (
      <AbsoluteFill style={{ transform: `scale(1.04) translateX(${Math.sin(t * 30) * 3 * frena}px)` }}>
        {t < C.pasillo ? <Calle off={off} t={t} /> : <Pasillo off={off} />}
        <Polvo x={560} t={t} />
        {/* Laika jalada (casi volando) con su cámara */}
        <Spr src="laika-perfil/corre" x={330} y={PISO - 30 - Math.abs(Math.sin(t * 12 + 1)) * 50 * frena} h={300} flip rot={-14 * frena} />
        <div style={{ position: 'absolute', left: 230, top: PISO - 300 + Math.sin(t * 12) * 10, fontSize: 70, transform: 'rotate(-10deg)' }}>📷</div>
        {/* la patita tomada */}
        <div style={{ position: 'absolute', left: 420, top: PISO - 205 - bob * 0.5, width: 120, height: 14, borderRadius: 7, background: '#c98a54', border: `4px solid ${LINE}`, transform: `rotate(${-8 + Math.sin(t * 12) * 6}deg)` }} />
        <Spr src={f} x={620} y={PISO - bob} h={340} flip rot={Math.sin(t * 24) * 2 * frena} />
        <div style={{ position: 'absolute', left: 720, top: PISO - 330 - bob, fontSize: 90, transform: `rotate(${15 + Math.sin(t * 12) * 10}deg)` }}>🍦</div>
        {FOTOS.map((m) => t > m && t < m + 0.6 && <div key={m} style={{ position: 'absolute', left: 170, top: PISO - 460, fontSize: 70, transform: `scale(${interpolate(t, [m, m + 0.15], [0.5, 1.1], clamp)})` }}>📸</div>)}
        <Velocidad t={t} op={frena * 0.8} />
        <Flash t={t} momentos={FOTOS} />
      </AbsoluteFill>
    );
  } else if (t < C.argos) {
    // close-up a Laika: la pregunta
    const z = k(t, [C.laika, C.argos], [2.6, 2.95]);
    escena = (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#fff4ea,#f3e2d4)' }}>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '540px 1180px', transform: `scale(${z}) translate(0px, ${(1 - z / 2.6) * 20}px)` }}>
          <Spr src="laika-perfil/pensando" x={540} y={1560} h={600} sy={1 + Math.sin(t * 2) * 0.01} />
        </div>
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, transparent 50%, rgba(0,0,0,0.35) 100%)' }} />
      </AbsoluteFill>
    );
  } else if (t < C.parque) {
    // close-up a Argos: entiende
    const entiende = t > C.argos + 0.8;
    const z = k(t, [C.argos, C.parque], [2.5, 2.8]);
    escena = (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#fff4ea,#f3e2d4)' }}>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '540px 1160px', transform: `scale(${z})` }}>
          <Spr src={entiende ? 'argos-hoja/feliz' : 'argos-hoja/sorprendido'} x={540} y={1560} h={entiende ? 560 : 580} sy={interpolate(t, [C.argos + 0.8, C.argos + 0.95, C.argos + 1.1], [0.95, 1.03, 1], clamp)} />
        </div>
        {entiende && <div style={{ position: 'absolute', left: 700, top: 640, fontSize: 90, opacity: interpolate(t, [C.argos + 0.8, C.argos + 1.1], [0, 1], clamp) }}>💡</div>}
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, transparent 50%, rgba(0,0,0,0.35) 100%)' }} />
      </AbsoluteFill>
    );
  } else {
    // plano general: caminan despacio y aprecian todo
    const camina = t < C.para;
    const off = (Math.min(t, C.para) - C.parque) * 140;
    const lt = t - C.para;
    escena = (
      <AbsoluteFill style={{ transform: `scale(${1.02 + (t - C.parque) * 0.004})` }}>
        <Parque off={off} t={t} />
        {camina ? (
          <>
            <Spr src="laika-perfil/camina" x={380} y={PISO + 60 - Math.abs(Math.sin(t * 5)) * 10} h={330} flip />
            <Spr src={Math.floor(t * 4) % 2 ? 'argos-perfil/correr1' : 'argos-perfil/correr2'} x={640} y={PISO + 60 - Math.abs(Math.sin(t * 5 + 1)) * 8} h={300} flip />
            <div style={{ position: 'absolute', left: 520, top: PISO - 150, fontSize: 80 }}>🍦</div>
          </>
        ) : (
          <>
            <Spr src={Math.floor(lt / 1.2) % 2 ? 'laika-perfil/celebra' : 'laika-perfil/frente'} x={380} y={PISO + 60} h={440} rot={Math.sin(t * 3) * 2} />
            <div style={{ position: 'absolute', left: 230, top: PISO - 200, fontSize: 80, transform: 'rotate(-12deg)' }}>📷</div>
            <Spr src="argos-perfil/saluda" x={700} y={PISO + 60} h={500} flip rot={Math.sin(t * 3) * 2} />
            <div style={{ position: 'absolute', left: 820, top: PISO - 640, fontSize: 70, transform: `scale(${1 + Math.abs(Math.sin(t * 3)) * 0.15})` }}>✨</div>
            <div style={{ position: 'absolute', left: 500, top: PISO - 420, fontSize: 70 }}>🍦</div>
            {Array.from({ length: 6 }, (_, i) => {
              const q = (lt * 0.4 + i / 6) % 1;
              return <div key={i} style={{ position: 'absolute', left: 520 + Math.sin(i * 2) * 120, top: PISO - 500 - q * 300, fontSize: 44, opacity: 1 - q }}>💗</div>;
            })}
          </>
        )}
        <Flash t={t} momentos={[13.0, 14.6]} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {escena}
      {t >= C.laika + 0.4 && <Texto a="¿Por qué corres, si ya estamos juntos? 💕" t={t} />}
      <Audio src={staticFile('momentos/corres.wav')} />
    </AbsoluteFill>
  );
};
