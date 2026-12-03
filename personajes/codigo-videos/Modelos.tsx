import React from 'react';
import { Img, staticFile } from 'remotion';

// Poses oficiales recortadas de las hojas (sin redibujar). src = "argos-perfil/saluda", "argos-hoja/triste", "laika-perfil/sentada"…
export const Spr: React.FC<{ src: string; x: number; y: number; h: number; rot?: number; sx?: number; sy?: number; flip?: boolean; origen?: string; opacity?: number; recorte?: string }> = ({
  src, x, y, h, rot = 0, sx = 1, sy = 1, flip, origen = '50% 100%', opacity = 1, recorte,
}) => (
  <div style={{ position: 'absolute', left: x, top: y - h, height: h, opacity, clipPath: recorte, transform: `translateX(-50%) scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: origen }}>
    <Img src={staticFile(`${src}.png`)} style={{ height: '100%' }} />
  </div>
);
