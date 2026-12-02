import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Sala } from '../gatitos/Gatitos';
import { Spr } from './Modelos';

// Laika le da un besito a Argos (modelos oficiales), con texto fijo arriba. Sin audio.
export const BESO_FPS = 30;
export const BESO_FRAMES = 10 * BESO_FPS;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const LINE = '#40171b';
const XA = 300; // Argos sentado de perfil
const XL = 778; // Laika cuando sus naricitas se tocan
const BESO = { x: 532, y: 1225 };

const Corazones: React.FC<{ t: number; desde: number; n?: number; x?: number; y?: number; r?: number }> = ({ t, desde, n = 10, x = BESO.x, y = BESO.y, r = 420 }) => {
  const lt = t - desde;
  if (lt < 0) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const p = ((lt * 0.7 + i / n) % 1);
        const ang = -Math.PI / 2 + ((i / n) - 0.5) * 2.4;
        const d = p * r;
        return (
          <div key={i} style={{ position: 'absolute', left: x + Math.cos(ang) * d - 35, top: y + Math.sin(ang) * d - 35 - p * 120, fontSize: 60 + (i % 3) * 20, opacity: Math.min(1, lt * 4) * (1 - p), transform: `rotate(${Math.sin(t * 3 + i) * 18}deg)` }}>
            {['💗', '💖', '❤️', '💕'][i % 4]}
          </div>
        );
      })}
    </>
  );
};

export const Besito: React.FC = () => {
  const t = useCurrentFrame() / BESO_FPS;
  const resp = 1 + Math.sin(t * 3) * 0.012;
  const sombra = (x: number, w: number) => <div style={{ position: 'absolute', left: x - w / 2, top: 1625, width: w, height: 40, borderRadius: '50%', background: 'rgba(90,50,20,0.16)' }} />;
  let argos: React.ReactNode;
  let laika: React.ReactNode;
  let extra: React.ReactNode = null;
  if (t < 3.6) {
    argos = <Spr src="argos-hoja/perfil-der" x={XA} y={1650} h={600} sy={resp} />;
    if (t < 1.8) {
      // Laika llega caminando desde la derecha
      const x = interpolate(t, [0, 1.8], [1350, 900], { ...clamp, easing: Easing.out(Easing.quad) });
      laika = <Spr src="laika-perfil/camina" x={x} y={1600 - Math.abs(Math.sin(t * 9)) * 22} h={470} rot={Math.sin(t * 18) * 2} />;
    } else {
      // se acerca de perfil y le da el besito
      const x = interpolate(t, [2.1, 2.9], [900, XL], { ...clamp, easing: Easing.inOut(Easing.cubic) });
      const inclina = interpolate(t, [2.4, 2.9, 3.4, 3.6], [0, -5, -5, 0], clamp);
      const muak = interpolate(t, [2.9, 3.0, 3.15], [1, 0.95, 1], clamp);
      laika = <Spr src="laika-perfil/perfil-der" x={x} y={1600} h={650} flip rot={inclina} sy={muak} />;
      if (t > 2.9) {
        const s = interpolate(t, [2.9, 3.1], [0, 1], { ...clamp, easing: Easing.out(Easing.back(3)) });
        extra = (
          <>
            <div style={{ position: 'absolute', left: BESO.x - 70, top: BESO.y - 200, fontSize: 140, transform: `scale(${s}) rotate(-12deg)` }}>💋</div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 130, color: '#ff6fa8', WebkitTextStroke: `14px ${LINE}`, paintOrder: 'stroke fill', transform: `scale(${s}) rotate(-6deg)` }}>¡Muak!</div>
            <div style={{ position: 'absolute', left: XA + 30, top: 1250, width: 90, height: 50, borderRadius: '50%', background: '#ff8fb0', opacity: 0.6 * s, filter: 'blur(4px)' }} />
          </>
        );
      }
    }
  } else {
    // Argos queda enamorado y Laika cariñosa a su lado
    const lt = t - 3.6;
    const pop = interpolate(lt, [0, 0.12, 0.3, 0.45], [0.8, 1.1, 0.96, 1], clamp);
    const salto = -Math.abs(Math.sin(lt * 7)) * 30;
    const otro = t > 7.2 && t < 8.0; // segundo besito rápido en la mejilla
    argos = <Spr src="argos-perfil/enamorado" x={330} y={1650 + salto} h={640 * pop} sx={1 / Math.sqrt(pop)} rot={Math.sin(t * 6) * 3} />;
    laika = otro ? (
      <Spr src="laika-perfil/perfil-der" x={720} y={1600} h={650} flip rot={-7} />
    ) : (
      <Spr src={Math.floor(lt / 0.9) % 2 ? 'laika-perfil/celebra' : 'laika-perfil/pensando'} x={760} y={1610} h={640} rot={-4 + Math.sin(t * 4) * 2} sy={resp} />
    );
    const latido = 1 + Math.abs(Math.sin(t * 5)) * 0.15;
    extra = (
      <>
        <Corazones t={t} desde={3.6} n={12} x={540} y={1150} r={520} />
        <div style={{ position: 'absolute', left: 540 - 90, top: 880, fontSize: 180, transform: `scale(${latido})` }}>💞</div>
        {otro && <div style={{ position: 'absolute', left: 470, top: 1000, fontSize: 120, transform: `scale(${interpolate(t, [7.2, 7.35], [0, 1], clamp)}) rotate(-12deg)` }}>💋</div>}
      </>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      <Sala t={t} />
      {sombra(XA, 420)}
      {sombra(800, 380)}
      {argos}
      {laika}
      {extra}
      <Corazones t={t} desde={2.95} n={8} r={300} />
      {/* texto fijo, estilo meme */}
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'white', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 56, padding: '24px 36px', borderRadius: 26, textAlign: 'center', lineHeight: 1.18, boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
          Mi amorcito siendo cariñosa porque ya me dieron el aguinaldo 🥰💸
        </div>
      </div>
    </AbsoluteFill>
  );
};
