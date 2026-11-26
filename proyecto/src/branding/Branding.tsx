import React from 'react';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill } from 'remotion';
import { Shiba } from '../perrito/Shiba';

const YELLOW = '#FFD400';
const FONT = 'Montserrat, sans-serif';
export const NOMBRE = 'Argos Recomienda';
export const LEMA = 'Ofertas y hallazgos con patitas 🐾';

// Fondo amarillo con huellitas
export const Fondo: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const paws = [];
  const step = 190;
  for (let y = -40, r = 0; y < h + step; y += step, r++) {
    for (let x = (r % 2) * (step / 2) - 40; x < w + step; x += step) {
      paws.push(
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${((x + y) % 60) - 30})`} fill="#000" opacity={0.06}>
          <ellipse cx={0} cy={14} rx={22} ry={18} />
          <circle cx={-22} cy={-12} r={9} />
          <circle cx={-8} cy={-24} r={9} />
          <circle cx={8} cy={-24} r={9} />
          <circle cx={22} cy={-12} r={9} />
        </g>,
      );
    }
  }
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #FFE45C 0%, #FFD400 55%, #F5B800 100%)' }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0 }}>
        {paws}
      </svg>
    </AbsoluteFill>
  );
};

// Bolsita de compras que Argos sostiene
export const Bolsa: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <svg viewBox="0 0 120 140" width={size} height={size * 1.17} style={style}>
    <path d="M38 40 Q38 8 60 8 Q82 8 82 40" stroke="#1a1a1a" strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M14 40 L106 40 L98 132 L22 132 Z" fill="#E8132B" />
    <path d="M14 40 L106 40 L104 56 L16 56 Z" fill="#c00f23" />
    <path d="M60 78 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2 z" fill="#FFD400" />
  </svg>
);

const Titulo: React.FC<{ size: number; lema?: number; align?: 'left' | 'center' }> = ({ size, lema, align = 'left' }) => (
  <div style={{ fontFamily: FONT, textAlign: align }}>
    <div style={{ fontSize: size * 0.55, fontWeight: 900, color: '#1a1a1a', lineHeight: 1, letterSpacing: 1 }}>ARGOS</div>
    <div
      style={{
        fontSize: size,
        fontWeight: 900,
        color: 'white',
        lineHeight: 1,
        WebkitTextStroke: `${Math.round(size * 0.12)}px #1a1a1a`,
        paintOrder: 'stroke fill',
        marginTop: size * 0.05,
      }}
    >
      Recomienda
    </div>
    {lema ? (
      <div
        style={{
          display: 'inline-block',
          marginTop: size * 0.25,
          background: '#1a1a1a',
          color: 'white',
          fontWeight: 800,
          fontSize: lema,
          padding: `${lema * 0.35}px ${lema * 0.8}px`,
          borderRadius: 999,
        }}
      >
        {LEMA}
      </div>
    ) : null}
  </div>
);

/* Foto de perfil 1080x1080: Argos al centro, cabe en el recorte circular */
export const Perfil: React.FC = () => (
  <AbsoluteFill>
    <Fondo w={1080} h={1080} />
    <div style={{ position: 'absolute', left: 50, top: 70, width: 980, height: 940 }}>
      <Shiba expr="feliz" tail={-10} />
    </div>
    <Bolsa size={250} style={{ position: 'absolute', left: 700, top: 640, transform: 'rotate(10deg)' }} />
  </AbsoluteFill>
);

/* Portada de Facebook 1640x624: contenido clave en el centro (≈1100 px), esquina inferior izquierda libre */
export const PortadaFacebook: React.FC = () => (
  <AbsoluteFill>
    <Fondo w={1640} h={624} />
    <div style={{ position: 'absolute', left: 245, top: 70, width: 500, height: 500 }}>
      <Shiba expr="guino" tail={-15} />
    </div>
    <Bolsa size={120} style={{ position: 'absolute', left: 635, top: 380, transform: 'rotate(12deg)' }} />
    <div style={{ position: 'absolute', left: 752, top: 165 }}>
      <Titulo size={86} lema={27} />
    </div>
  </AbsoluteFill>
);

/* Banner de YouTube 2560x1440: todo lo importante dentro de la zona segura central 1546x423 */
export const BannerYouTube: React.FC = () => (
  <AbsoluteFill>
    <Fondo w={2560} h={1440} />
    {/* zona segura: x 507–2053, y 508–931 */}
    <div style={{ position: 'absolute', left: 620, top: 480, width: 480, height: 460 }}>
      <Shiba expr="guino" tail={-15} />
    </div>
    <Bolsa size={120} style={{ position: 'absolute', left: 1000, top: 790, transform: 'rotate(12deg)' }} />
    <div style={{ position: 'absolute', left: 1150, top: 560 }}>
      <Titulo size={122} lema={36} />
    </div>
  </AbsoluteFill>
);
