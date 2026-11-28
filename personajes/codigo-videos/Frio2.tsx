import React from 'react';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from './Modelos';

export const FRIO2_FPS = 30;
const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Línea de tiempo (s). Sin narrador hasta el cierre.
const T = { cama: 0, caras: 3.0, patas: 4.6, cel: 5.8, laika: 8.6, caja: 10.0, calientitos: 12.6, patasFelices: 15.6, producto: 17.0, fin: 21.8 };
export const FRIO2_FRAMES = Math.round(T.fin * FRIO2_FPS);
const VOZ_INICIO = T.producto + 0.6;

const Nieve: React.FC<{ t: number; n?: number }> = ({ t, n = 30 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 9301 + 49297) % 233280) / 233280;
      const y = ((t * (60 + (i % 6) * 20) + i * 140) % 2000) - 40;
      return <div key={i} style={{ position: 'absolute', left: `calc(${x * 100}% + ${Math.sin(t * 2 + i) * 12}px)`, top: y, width: 8 + (i % 4) * 4, height: 8 + (i % 4) * 4, borderRadius: '50%', background: '#fff', opacity: 0.85 }} />;
    })}
  </>
);

// Recámara con cama de humanos. cobija: 'fina' (sábana delgada, de noche fría) o 'azul' (el cobertor nuevo, cálido)
const Recamara: React.FC<{ t: number; calido?: boolean; children?: React.ReactNode }> = ({ t, calido, children }) => (
  <AbsoluteFill style={{ background: calido ? 'linear-gradient(180deg,#5b4a7a 0%,#7a5d86 60%,#4a3a5e 60%)' : 'linear-gradient(180deg,#1c2550 0%,#2b3a73 60%,#232a52 60%)' }}>
    {/* ventana con nieve */}
    <div style={{ position: 'absolute', left: 620, top: 230, width: 340, height: 420, background: 'linear-gradient(180deg,#0c1533,#1d2e63)', border: `16px solid #e9eef8`, outline: `6px solid ${LINE}`, borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: 34, top: 34, width: 64, height: 64, borderRadius: '50%', background: '#fdf3c8' }} />
      <Nieve t={t} n={14} />
    </div>
    {/* lámpara cálida cuando ya tienen cobija */}
    {calido && <div style={{ position: 'absolute', left: -200, top: 300, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,200,120,0.45), transparent 65%)' }} />}
    {/* cabecera de la cama */}
    <div style={{ position: 'absolute', left: 60, top: 760, width: 960, height: 420, background: '#8a5a3c', borderRadius: '40px 40px 0 0', border: `8px solid ${LINE}` }} />
    {/* almohadas */}
    <div style={{ position: 'absolute', left: 120, top: 930, width: 400, height: 170, background: '#f3f3f8', borderRadius: 60, border: `7px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 560, top: 930, width: 400, height: 170, background: '#f3f3f8', borderRadius: 60, border: `7px solid ${LINE}` }} />
    {children}
  </AbsoluteFill>
);

// Sábana / cobija encima de los cuerpos (asoman cabeza y patitas)
const Cobija: React.FC<{ tipo: 'fina' | 'azul'; t: number }> = ({ tipo, t }) => (
  <div
    style={{
      position: 'absolute',
      left: 30,
      right: 30,
      top: 1300 + (tipo === 'fina' ? Math.sin(t * 60) * 3 : 0),
      height: 700,
      background: tipo === 'azul' ? 'linear-gradient(180deg,#9cc5ea,#7fb0de)' : 'repeating-linear-gradient(90deg,#e8e8ee 0 60px,#dcdce6 60px 120px)',
      borderRadius: '70px 70px 0 0',
      border: `8px solid ${LINE}`,
      boxShadow: tipo === 'azul' ? 'inset 0 22px 0 rgba(255,255,255,0.35)' : undefined,
    }}
  >
    {tipo === 'azul' && <div style={{ position: 'absolute', left: 40, right: 40, top: 30, height: 10, borderRadius: 6, background: 'rgba(255,255,255,0.5)' }} />}
  </div>
);

const Vaho: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => (
  <>
    {[0, 1].map((i) => {
      const p = ((t + i * 0.6) % 1.2) / 1.2;
      return <div key={i} style={{ position: 'absolute', left: x + p * 40, top: y - p * 120, width: 40 + p * 60, height: 30 + p * 40, borderRadius: '50%', background: '#fff', opacity: 0.55 * (1 - p), filter: 'blur(3px)' }} />;
    })}
  </>
);

/* ---------------- Escenas (modelos oficiales) ---------------- */
const tiembla = (t: number, k = 5) => Math.sin(t * 60) * k;

const Cama: React.FC<{ t: number; lt: number }> = ({ t, lt }) => (
  <Recamara t={t}>
    <Spr src="modelos/argos/asustado" x={320 + tiembla(t)} y={1400} h={400} />
    <Spr src="modelos/laika/asustada" x={760 - tiembla(t + 0.2)} y={1400} h={380} />
    <Cobija tipo="fina" t={t} />
    <Vaho t={t} x={300} y={1120} />
    <Vaho t={t + 0.5} x={760} y={1130} />
    <Nieve t={t} n={18} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontSize: 150, transform: `scale(${interpolate(lt, [0, 0.3], [0, 1], clamp)})` }}>🥶</div>
  </Recamara>
);

const Caras: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const z = interpolate(lt, [0, 1.6], [1, 1.1], clamp);
  return (
    <AbsoluteFill style={{ background: '#2b3a73', transform: `scale(${z})` }}>
      <Spr src="modelos/argos/triste-cara" x={340 + tiembla(t)} y={1000} h={620} />
      <Spr src="modelos/laika/asustada" x={720 - tiembla(t + 0.3)} y={1640} h={500} />
      <Nieve t={t} n={24} />
    </AbsoluteFill>
  );
};

// Los dos temblando de frío sobre la sábana delgada
const Patas: React.FC<{ t: number; lt: number }> = ({ t, lt }) => (
  <AbsoluteFill style={{ background: 'repeating-linear-gradient(90deg,#e8e8ee 0 60px,#dcdce6 60px 120px)' }}>
    <Spr src="modelos/argos/triste" x={330 + tiembla(t, 7)} y={1400} h={interpolate(lt, [0, 1.2], [640, 680], clamp)} />
    <Spr src="modelos/laika/triste" x={790 - tiembla(t + 0.2, 7)} y={1300} h={interpolate(lt, [0, 1.2], [520, 550], clamp)} />
    <div style={{ position: 'absolute', left: 560, right: -20, top: 1150, height: 800, background: 'repeating-linear-gradient(90deg,#f2f2f7 0 60px,#e4e4ee 60px 120px)', borderRadius: '60px 0 0 0', borderTop: `8px solid ${LINE}`, borderLeft: `8px solid ${LINE}`, transform: `translateY(${tiembla(t, 3)}px)` }} />
    <Vaho t={t} x={300} y={1000} />
    <Nieve t={t} n={20} />
  </AbsoluteFill>
);

const Celular: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const compro = lt > 1.9;
  const zoom = interpolate(lt, [0, 0.8], [1, 1.18], { ...clamp, easing: Easing.out(Easing.cubic) });
  const tap = interpolate(lt, [1.7, 2.1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: '#2b3a73' }}>
      <div style={{ position: 'absolute', left: 230, top: 200, width: 640, height: 1080, transform: `scale(${zoom}) rotate(-3deg)`, transformOrigin: 'center' }}>
        <div style={{ width: '100%', height: '100%', background: '#16161c', borderRadius: 64, padding: 18, boxSizing: 'border-box', border: `8px solid ${LINE}` }}>
          <div style={{ width: '100%', height: '100%', background: '#fff', borderRadius: 46, overflow: 'hidden', position: 'relative', fontFamily: FONT }}>
            <div style={{ background: '#FFE14D', padding: 20, fontWeight: 800, fontSize: 30, color: '#333' }}>🔍 cobertor matrimonial</div>
            <Img src={staticFile('historias/cobertor.png')} style={{ width: '100%', height: 520, objectFit: 'cover' }} />
            <div style={{ padding: '14px 26px' }}>
              <div style={{ fontSize: 26, color: '#999', textDecoration: 'line-through', fontWeight: 700 }}>$260</div>
              <div style={{ fontSize: 66, fontWeight: 900, color: '#222' }}>$185 <span style={{ fontSize: 30, color: '#00a650' }}>28% OFF</span></div>
            </div>
            <div style={{ position: 'absolute', left: 26, right: 26, bottom: 30, height: 96, borderRadius: 18, background: compro ? '#00a650' : '#3483FA', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 40, transform: `scale(${lt > 1.75 && lt < 1.95 ? 0.94 : 1})` }}>
              {compro ? '¡Comprado! ✓' : 'Comprar ahora'}
            </div>
            {lt > 1.7 && <div style={{ position: 'absolute', left: 300 - tap * 120, bottom: 78 - tap * 120, width: tap * 240, height: tap * 240, borderRadius: '50%', border: '8px solid rgba(255,255,255,0.9)', opacity: 1 - tap }} />}
          </div>
        </div>
      </div>
      {/* Argos decidido asoma; al comprar, feliz */}
      <Spr src={compro ? 'argos-hoja/feliz' : 'argos-hoja/enojado'} x={250} y={2120} h={960} sy={compro ? interpolate(lt, [1.9, 2.05, 2.2], [0.9, 1.06, 1], clamp) : 1} />
    </AbsoluteFill>
  );
};

const LaikaAmor: React.FC<{ t: number; lt: number }> = ({ t, lt }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #ffd6e6, #f7a8c8)' }}>
    <Spr src={lt < 0.8 ? 'laika-perfil/pensando' : 'laika-perfil/celebra'} x={540} y={1950} h={interpolate(lt, [0, 1.4], [1450, 1520], clamp)} rot={Math.sin(t * 6) * 2} />
    {[0, 1, 2, 3].map((i) => {
      const p = ((t + i * 0.35) % 1.4) / 1.4;
      return <div key={i} style={{ position: 'absolute', left: 140 + i * 230 + Math.sin(p * 6 + i) * 30, top: 520 - p * 380, fontSize: 80, opacity: 1 - p }}>💗</div>;
    })}
  </AbsoluteFill>
);

const Caja: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const xA = interpolate(lt, [0, 1.1], [-400, 390], { ...clamp, easing: Easing.out(Easing.cubic) });
  const xL = interpolate(lt, [0.15, 1.25], [-650, 150], { ...clamp, easing: Easing.out(Easing.cubic) });
  const abre = lt > 1.5;
  const salta = interpolate(lt, [1.5, 1.9], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const corren = lt < 1.25;
  const paso = Math.floor(t * 8) % 2;
  const brinco = abre ? -Math.abs(Math.sin((lt - 1.5) * 9)) * 40 : 0;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#F6E7D0 0%,#F6E7D0 70%,#D8B48A 70%,#C99E72 100%)' }}>
      <div style={{ position: 'absolute', left: 640, top: 520, width: 380, height: 840, background: '#8B5A3C', border: `10px solid ${LINE}`, borderRadius: '16px 16px 0 0' }} />
      <div style={{ position: 'absolute', left: 600, top: 1150, width: 320, height: 260, background: '#C98F55', border: `8px solid ${LINE}`, borderRadius: 10 }}>
        <div style={{ position: 'absolute', left: 135, top: 0, width: 40, height: '100%', background: '#e8c38f' }} />
      </div>
      {abre && <div style={{ position: 'absolute', left: 600, top: 1150 - salta * 300, width: 320, height: 200, background: 'linear-gradient(180deg,#9cc5ea,#7fb0de)', border: `8px solid ${LINE}`, borderRadius: 40, transform: `rotate(${-8 + salta * 8}deg)` }} />}
      {abre && <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 110, color: '#FFD400', WebkitTextStroke: `13px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${salta}) rotate(-5deg)` }}>¡LLEGÓ!</div>}
      {corren ? (
        <>
          <Spr src={paso ? 'laika-perfil/corre' : 'laika-perfil/camina'} x={xL} y={1420 - Math.abs(Math.sin(t * 11)) * 24} h={420} flip />
          <Spr src={paso ? 'argos-perfil/correr2' : 'argos-perfil/correr1'} x={xA} y={1430 - Math.abs(Math.sin(t * 11 + 1)) * 24} h={400} flip />
        </>
      ) : (
        <>
          <Spr src={abre ? 'laika-perfil/celebra' : 'laika-perfil/de-pie'} x={150} y={1420 + brinco} h={abre ? 600 : 440} flip={!abre} />
          <Spr src={abre ? 'argos-perfil/celebra' : 'argos-hoja/sorprendido'} x={400} y={1430 + brinco * 0.8} h={abre ? 640 : 520} />
        </>
      )}
    </AbsoluteFill>
  );
};

const Calientitos: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const z = interpolate(lt, [0, 3], [1.08, 1], clamp);
  const duermen = lt > 1.5;
  const resp = 1 + Math.sin(t * 2.2) * 0.025;
  return (
    <AbsoluteFill style={{ transform: `scale(${z})` }}>
      <Recamara t={t} calido>
        <Spr src={duermen ? 'argos-perfil/dormir' : 'argos-hoja/acostado'} x={310} y={1370} h={duermen ? 440 : 430} sy={resp} />
        <Spr src={duermen ? 'laika-perfil/acurrucada' : 'laika-perfil/acostada'} x={770} y={1370} h={duermen ? 470 : 440} sy={resp} />
        <Cobija tipo="azul" t={t} />
        {[0, 1, 2].map((i) => {
          const p = ((t + i * 0.6) % 1.8) / 1.8;
          return <div key={i} style={{ position: 'absolute', left: 470 + i * 50, top: 860 - p * 300, fontSize: 70, opacity: 1 - p }}>{i % 2 ? '💗' : '💤'}</div>;
        })}
      </Recamara>
    </AbsoluteFill>
  );
};

// Close-up: los dos felices y calientitos bajo el cobertor nuevo
const PatasFelices: React.FC<{ t: number; lt: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: '#7a5d86' }}>
    <Spr src="argos-perfil/enamorado" x={320} y={1500 + Math.sin(t * 2) * 6} h={1050} rot={-5} />
    <Spr src="laika-perfil/acostada" x={760} y={1380 + Math.sin(t * 2 + 1) * 6} h={640} rot={4} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1180, height: 760, background: 'linear-gradient(180deg,#9cc5ea,#7fb0de)', borderTop: `8px solid ${LINE}`, borderRadius: '60px 60px 0 0' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', fontSize: 110 }}>💗</div>
  </AbsoluteFill>
);

const Producto: React.FC<{ t: number; lt: number }> = ({ t, lt }) => {
  const s = interpolate(lt, [0, 0.35], [0.85, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#FFF6D6,#FFE7A3)', fontFamily: FONT }}>
      <div style={{ position: 'absolute', top: 180, left: 60, right: 60, textAlign: 'center', fontWeight: 900, fontSize: 84, color: '#fff', WebkitTextStroke: `14px ${LINE}`, paintOrder: 'stroke fill', lineHeight: 1.05, opacity: interpolate(lt, [0.5, 0.8], [0, 1], clamp) }}>
        ¿Estás listo para este frío?
      </div>
      <div style={{ position: 'absolute', left: 140, top: 470, width: 800, height: 760, background: '#fff', borderRadius: 48, border: `10px solid ${LINE}`, overflow: 'hidden', transform: `scale(${s}) rotate(-2deg)` }}>
        <Img src={staticFile('historias/cobertor.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ position: 'absolute', right: 40, top: 420, width: 220, height: 220, borderRadius: '50%', background: '#E8132B', border: '10px solid #fff', color: '#fff', fontWeight: 900, fontSize: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(12deg) scale(${interpolate(lt, [0.3, 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) })})` }}>
        −28%
      </div>
      <div style={{ position: 'absolute', left: 560, top: 1200, background: LINE, borderRadius: 30, padding: '14px 30px', textAlign: 'right', transform: 'rotate(-3deg)' }}>
        <div style={{ fontSize: 34, fontWeight: 800, color: '#bdbdbd', textDecoration: 'line-through' }}>antes $260</div>
        <div style={{ fontSize: 110, fontWeight: 900, color: '#FFD400', lineHeight: 1 }}>$185</div>
      </div>
      <Spr src="argos-perfil/sentado" x={170} y={1560} h={440} sy={1 + Math.sin(t * 3) * 0.012} />
      <Spr src="laika-perfil/sentada" x={410} y={1560} h={420} sy={1 + Math.sin(t * 3 + 1) * 0.012} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1640, display: 'flex', justifyContent: 'center', opacity: interpolate(lt, [1.8, 2.1], [0, 1], clamp) }}>
        <div style={{ background: '#FFD400', color: LINE, fontWeight: 900, fontSize: 52, padding: '18px 36px', borderRadius: 999, border: `6px solid ${LINE}` }}>👇 Link en la descripción</div>
      </div>
    </AbsoluteFill>
  );
};

const ESCENAS: [number, React.FC<{ t: number; lt: number }>][] = [
  [T.cama, Cama],
  [T.caras, Caras],
  [T.patas, Patas],
  [T.cel, Celular],
  [T.laika, LaikaAmor],
  [T.caja, Caja],
  [T.calientitos, Calientitos],
  [T.patasFelices, PatasFelices],
  [T.producto, Producto],
];

export const Frio2: React.FC = () => {
  const t = useCurrentFrame() / FRIO2_FPS;
  let i = 0;
  ESCENAS.forEach(([s], k) => {
    if (t >= s) i = k;
  });
  const [inicio, S] = ESCENAS[i];
  const lt = t - inicio;
  const golpe = interpolate(lt, [0, 0.15, 0.4], [1.05, 1.02, 1], clamp);
  const flash = interpolate(lt, [0, 0.1], [0.5, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      <AbsoluteFill style={{ transform: `scale(${golpe})` }}>
        <S t={t} lt={lt} />
      </AbsoluteFill>
      {i > 0 && <AbsoluteFill style={{ background: '#fff', opacity: flash }} />}
      <Audio src={staticFile('frio/musica.wav')} volume={(f) => (f >= VOZ_INICIO * FRIO2_FPS ? 0.35 : 1)} />
      <Sequence from={Math.round(VOZ_INICIO * FRIO2_FPS)}>
        <Audio src={staticFile('frio/voz.wav')} />
      </Sequence>
    </AbsoluteFill>
  );
};
