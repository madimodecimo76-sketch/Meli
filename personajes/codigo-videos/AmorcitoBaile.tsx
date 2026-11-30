import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Sala, BEAT, G_FPS, G_FRAMES } from '../gatitos/Gatitos';
import { Spr } from './Modelos';

// Solo baile, sin textos ni música (el usuario pone la música aparte). Igual que el de los gatitos, ahora con Argos y Laika (modelos oficiales) bailando al ritmo (120 BPM)
export const BAILE_FPS = G_FPS;
export const BAILE_FRAMES = G_FRAMES;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const AmorcitoBaile: React.FC = () => {
  const t = useCurrentFrame() / G_FPS;
  const quiebra = false; // solo baile, sin remate
  const beat = Math.floor(t / BEAT);
  const fb = (t % BEAT) / BEAT; // fase dentro del golpe
  const lado = beat % 2 ? 1 : -1;
  const salto = quiebra ? 0 : -Math.sin(Math.PI * fb) * 46;
  const sy = quiebra ? 1 : interpolate(fb, [0, 0.12, 0.3, 1], [0.86, 1.06, 1, 1], clamp);
  const sx = 1 / Math.sqrt(sy);
  const rot = quiebra ? 0 : lado * 6;
  const intro = interpolate(t, [0, 0.4], [0.85, 1], clamp);
  const shake = quiebra ? Math.sin(t * 80) * 6 : 0;
  // paso de baile: saluda / celebra, y cada dos golpes cambia de lado (espejo)
  const a = ['argos-perfil/saluda', 'argos-perfil/celebra'][beat % 2];
  const l = ['laika-perfil/saluda', 'laika-perfil/celebra'][(beat + 1) % 2];
  const espejo = Math.floor(beat / 2) % 2 === 1;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      <Sala t={t} />
      <AbsoluteFill style={{ transform: `scale(${intro})`, transformOrigin: '50% 85%' }}>
        <Spr src={quiebra ? 'argos-hoja/sorprendido' : a} x={290 + lado * 14 + shake} y={1640 + salto} h={760} sx={sx} sy={sy} rot={rot} flip={!quiebra && espejo} />
        <Spr src={quiebra ? 'laika-perfil/triste' : l} x={790 + lado * 14 - shake} y={1640 + salto} h={720} sx={sx} sy={sy} rot={rot} flip={!quiebra && espejo} />
      </AbsoluteFill>
      {/* texto fijo, estilo meme */}
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'white', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 54, padding: '24px 36px', borderRadius: 26, textAlign: 'center', lineHeight: 1.18, boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
          Mi amorcito y yo después de gastarnos el aguinaldo, porque el dinero vuelve, pero las promociones no 🛒💸
        </div>
      </div>
    </AbsoluteFill>
  );
};
