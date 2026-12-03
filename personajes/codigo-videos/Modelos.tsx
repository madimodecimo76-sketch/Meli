import React from 'react';
import { Img, staticFile } from 'remotion';

// versiones mejoradas con Real-ESRGAN (contornos nítidos): public/hd/...
const HD = ['laika-perfil/', 'argos-perfil/', 'argos-hoja/', 'modelos/'];
// Poses oficiales recortadas de las hojas (sin redibujar). src = "argos-perfil/saluda", "argos-hoja/triste", "laika-perfil/sentada"…
export const Spr: React.FC<{ src: string; x: number; y: number; h: number; rot?: number; sx?: number; sy?: number; flip?: boolean; origen?: string; opacity?: number; recorte?: string }> = ({
  src, x, y, h, rot = 0, sx = 1, sy = 1, flip, origen = '50% 100%', opacity = 1, recorte,
}) => (
  <div style={{ position: 'absolute', left: x, top: y - h, height: h, opacity, clipPath: recorte, transform: `translateX(-50%) scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: origen }}>
    <Img src={staticFile(`${HD.some((d) => src.startsWith(d)) ? 'hd/' : ''}${src}.png`)} style={{ height: '100%' }} />
  </div>
);
