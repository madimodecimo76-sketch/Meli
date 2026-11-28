import React from 'react';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

// Demo de Argos animado usando las poses de su hoja de personaje (recortadas tal cual, sin redibujar)
export const SPR_FPS = 30;
const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type Pose =
  | 'frente' | 'perfil-der' | 'espalda' | 'perfil-izq' | 'de-pie' | 'feliz' | 'triste' | 'enojado'
  | 'sorprendido' | 'dormido' | 'acostado' | 'corriendo' | 'arriba' | 'abajo' | 'estirandose';
const ALTO: Record<Pose, number> = {
  frente: 582, 'perfil-der': 586, espalda: 580, 'perfil-izq': 590, 'de-pie': 626, feliz: 508, triste: 502, enojado: 486,
  sorprendido: 500, dormido: 412, acostado: 340, corriendo: 426, arriba: 460, abajo: 438, estirandose: 446,
};

// Dibuja una pose apoyada en el piso (pie en y), con escala y transformaciones de animación
const Argos: React.FC<{ pose: Pose; x?: number; piso?: number; esc?: number; sx?: number; sy?: number; rot?: number; dy?: number; flip?: boolean; opacity?: number }> = ({
  pose,
  x = 540,
  piso = 1500,
  esc = 1.25,
  sx = 1,
  sy = 1,
  rot = 0,
  dy = 0,
  flip,
  opacity = 1,
}) => {
  const h = ALTO[pose] * esc;
  return (
    <div style={{ position: 'absolute', left: x, top: piso - h + dy, height: h, transform: `translateX(-50%) scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: '50% 100%', opacity }}>
      <Img src={staticFile(`argos-hoja/${pose}.png`)} style={{ height: '100%' }} />
    </div>
  );
};

const Sombra: React.FC<{ x?: number; w?: number; piso?: number; k?: number }> = ({ x = 540, w = 360, piso = 1500, k = 1 }) => (
  <div style={{ position: 'absolute', left: x - (w * k) / 2, top: piso - 18, width: w * k, height: 36, borderRadius: '50%', background: 'rgba(80,40,20,0.15)' }} />
);

const Etiqueta: React.FC<{ texto: string; lt: number }> = ({ texto, lt }) => (
  <div style={{ position: 'absolute', top: 1620, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: interpolate(lt, [0, 0.2], [0, 1], clamp) }}>
    <div style={{ background: '#FFE9C9', color: LINE, fontFamily: FONT, fontWeight: 900, fontSize: 52, padding: '12px 36px', borderRadius: 999, border: `5px solid ${LINE}` }}>{texto}</div>
  </div>
);

// rebote de entrada (estirar y aplastar)
const entrada = (lt: number) => {
  const sy = interpolate(lt, [0, 0.12, 0.26, 0.4], [0.7, 1.12, 0.94, 1], clamp);
  return { sy, sx: 1 / Math.sqrt(sy) };
};

/* ---------------- Escenas ---------------- */
type Esc = { dur: number; label?: string; C: React.FC<{ t: number; lt: number }> };

const Intro: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const caida = interpolate(lt, [0, 0.35], [-900, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const e = entrada(lt - 0.35);
  const resp = 1 + Math.sin(t * 3) * 0.012;
  return (
    <>
      <Sombra k={interpolate(lt, [0, 0.35], [0.4, 1], clamp)} />
      <Argos pose="frente" dy={caida} sx={lt > 0.35 ? e.sx : 1} sy={(lt > 0.35 ? e.sy : 1.08) * resp} />
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#fff', WebkitTextStroke: `16px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${interpolate(lt, [0.5, 0.75], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) })})` }}>
        ARGOS
      </div>
    </>
  );
};

// Vuelta completa: frente → perfil → espalda → perfil → frente, con giro de "carta" entre poses
const Vuelta: React.FC<{ t: number; lt: number }> = ({ lt }) => {
  const orden: Pose[] = ['frente', 'perfil-der', 'espalda', 'perfil-izq', 'frente'];
  const paso = 0.55;
  const i = Math.min(orden.length - 1, Math.floor(lt / paso));
  const f = (lt % paso) / paso;
  const giro = i < orden.length - 1 && f > 0.75 ? 1 - (f - 0.75) * 4 * 0.85 : i > 0 && f < 0.2 ? 0.15 + f * 4.25 : 1;
  const salto = -Math.sin(Math.min(1, f / 0.8) * Math.PI) * (i < orden.length - 1 ? 40 : 0);
  return (
    <>
      <Sombra k={1 + salto / 300} />
      <Argos pose={orden[i]} sx={Math.max(0.15, giro)} dy={salto} />
    </>
  );
};

const DePie: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const brinco = -Math.abs(Math.sin(t * 7)) * 70;
  const e = entrada(lt);
  return (
    <>
      <Sombra k={1 + brinco / 250} />
      <Argos pose="de-pie" dy={brinco} sx={e.sx} sy={e.sy * (1 + Math.abs(Math.sin(t * 7)) * 0.04)} rot={Math.sin(t * 7) * 3} />
    </>
  );
};

const Emocion: (pose: Pose, fx: 'rebote' | 'llanto' | 'temblor' | 'susto') => React.FC<{ t: number; lt: number }> = (pose, fx) => ({ t, lt }) => {
  const e = entrada(lt);
  let dy = 0;
  let rot = 0;
  let x = 540;
  let extra: React.ReactNode = null;
  if (fx === 'rebote') {
    dy = -Math.abs(Math.sin(t * 8)) * 40;
    rot = Math.sin(t * 8) * 4;
  }
  if (fx === 'llanto') {
    rot = Math.sin(t * 2) * 2;
    extra = [0, 1].map((k) => {
      const p = ((lt + k * 0.5) % 1) / 1;
      return <div key={k} style={{ position: 'absolute', left: k ? 600 : 440, top: 1080 + p * 260, width: 26, height: 36, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: '#7fc6ff', border: `4px solid ${LINE}`, opacity: 1 - p }} />;
    });
  }
  if (fx === 'temblor') {
    x = 540 + Math.sin(t * 70) * 8;
    extra = <AbsoluteFill style={{ background: 'rgba(255,60,40,0.10)' }} />;
  }
  if (fx === 'susto') {
    dy = -interpolate(lt, [0, 0.18, 0.45], [0, 160, 0], clamp);
  }
  return (
    <>
      {extra}
      <Sombra k={1 + dy / 400} x={x} />
      <Argos pose={pose} x={x} dy={dy} rot={rot} sx={e.sx} sy={e.sy} />
    </>
  );
};

const Corriendo: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const x = interpolate(lt, [0, 2.6], [-400, 1480], clamp);
  const bob = -Math.abs(Math.sin(t * 16)) * 45;
  return (
    <>
      {[0, 1, 2, 3].map((k) => {
        const p = ((lt + k * 0.18) % 0.72) / 0.72;
        return <div key={k} style={{ position: 'absolute', left: x - 420 - p * 120, top: 1430 - p * 40, width: 70 + p * 60, height: 50 + p * 30, borderRadius: '50%', background: '#E9D4B8', border: `4px solid ${LINE}`, opacity: 1 - p }} />;
      })}
      <Sombra x={x} w={420} />
      <Argos pose="corriendo" x={x} dy={bob} rot={Math.sin(t * 16) * 3} esc={1.3} />
    </>
  );
};

const Arriba: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const e = entrada(lt);
  return (
    <>
      {[0, 1, 2].map((k) => {
        const tw = 0.5 + 0.5 * Math.sin(t * 6 + k * 2);
        return <div key={k} style={{ position: 'absolute', left: 380 + k * 160, top: 520 + (k % 2) * 80, fontSize: 70, opacity: tw, transform: `scale(${0.7 + tw * 0.5})` }}>✨</div>;
      })}
      <Sombra />
      <Argos pose="arriba" sx={e.sx} sy={e.sy * (1 + Math.sin(t * 3) * 0.02)} />
    </>
  );
};

const Abajo: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const e = entrada(lt);
  return (
    <>
      <Sombra />
      <Argos pose="abajo" sx={e.sx} sy={e.sy} rot={Math.sin(t * 2.5) * 3} />
    </>
  );
};

const Estira: React.FC<{ t: number; lt: number }> = ({ lt }) => {
  const k = Math.sin(Math.min(1, lt / 1.4) * Math.PI);
  return (
    <>
      <Sombra w={420} />
      <Argos pose="estirandose" sx={1 + k * 0.12} sy={1 - k * 0.06} esc={1.35} />
    </>
  );
};

const Acostado: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const e = entrada(lt);
  return (
    <>
      <Sombra w={520} />
      <Argos pose="acostado" esc={1.45} sx={e.sx} sy={e.sy * (1 + Math.sin(t * 2.4) * 0.02)} />
    </>
  );
};

const Dormido: React.FC<{ t: number; lt: number }> = ({ t }) => (
  <>
    <AbsoluteFill style={{ background: 'rgba(40,40,110,0.18)' }} />
    <Sombra w={560} />
    <Argos pose="dormido" esc={1.45} sy={1 + Math.sin(t * 2) * 0.03} />
    {[0, 1, 2].map((k) => {
      const p = ((t + k * 0.7) % 2.1) / 2.1;
      return <div key={k} style={{ position: 'absolute', left: 700 + p * 120, top: 880 - p * 260, fontFamily: FONT, fontWeight: 900, fontSize: 60 + k * 14, color: '#5aa7d8', WebkitTextStroke: `5px ${LINE}`, paintOrder: 'stroke fill', opacity: 1 - p }}>z</div>;
    })}
  </>
);

const Final: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const e = entrada(lt);
  return (
    <>
      <Sombra />
      <Argos pose="feliz" sx={e.sx} sy={e.sy} dy={-Math.abs(Math.sin(t * 6)) * 30} />
      <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 120, color: '#fff', WebkitTextStroke: `15px ${LINE}`, paintOrder: 'stroke fill', lineHeight: 1.05 }}>
        ¡Hola!
        <br />
        Soy Argos 🐾
      </div>
    </>
  );
};

const ESCENAS: Esc[] = [
  { dur: 2.4, C: Intro },
  { dur: 2.9, label: 'Vuelta completa', C: Vuelta },
  { dur: 2.0, label: 'De pie', C: DePie },
  { dur: 1.8, label: 'Feliz', C: Emocion('feliz', 'rebote') },
  { dur: 1.8, label: 'Triste', C: Emocion('triste', 'llanto') },
  { dur: 1.6, label: 'Enojado', C: Emocion('enojado', 'temblor') },
  { dur: 1.6, label: 'Sorprendido', C: Emocion('sorprendido', 'susto') },
  { dur: 2.6, label: 'Corriendo', C: Corriendo },
  { dur: 1.7, label: 'Mirando arriba', C: Arriba },
  { dur: 1.6, label: 'Mirando abajo', C: Abajo },
  { dur: 1.8, label: 'Estirándose', C: Estira },
  { dur: 1.6, label: 'Acostado', C: Acostado },
  { dur: 2.4, label: 'Dormido', C: Dormido },
  { dur: 2.6, C: Final },
];
export const SPR_FRAMES = Math.round(ESCENAS.reduce((a, e) => a + e.dur, 0) * SPR_FPS);

export const ArgosAnimado: React.FC = () => {
  const t = useCurrentFrame() / SPR_FPS;
  let acc = 0;
  let i = 0;
  for (; i < ESCENAS.length - 1; i++) {
    if (t < acc + ESCENAS[i].dur) break;
    acc += ESCENAS[i].dur;
  }
  const { C, label } = ESCENAS[i];
  const lt = t - acc;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#FFF7EE 0%,#FFEBD6 72%,#F8D9B6 72%,#F1CC9F 100%)' }}>
      {/* huellitas de fondo */}
      {Array.from({ length: 14 }, (_, k) => (
        <div key={k} style={{ position: 'absolute', left: (k * 233) % 1000, top: 120 + ((k * 389) % 1100), fontSize: 60, opacity: 0.08, transform: `rotate(${(k * 47) % 60 - 30}deg)` }}>🐾</div>
      ))}
      <C t={t} lt={lt} />
      {label && <Etiqueta texto={label} lt={lt} />}
      <AbsoluteFill style={{ background: '#fff', opacity: i > 0 ? interpolate(lt, [0, 0.08], [0.45, 0], clamp) : 0 }} />
      <Audio src={staticFile('argos-hoja/musica.wav')} />
    </AbsoluteFill>
  );
};
