import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Spr } from './Modelos';

const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';
const T: React.FC<{ children: React.ReactNode; size: number; color?: string; stroke?: number }> = ({ children, size, color = '#fff', stroke = 16 }) => (
  <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color, WebkitTextStroke: `${stroke}px ${LINE}`, paintOrder: 'stroke fill', lineHeight: 1.08, textAlign: 'center' }}>{children}</div>
);

// Portada del video del cobertor con los modelos oficiales de Argos y Laika
export const PortadaCobertor: React.FC = () => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg,#1c2550 0%,#2b3a73 55%,#7fb0de 100%)' }}>
    {Array.from({ length: 40 }, (_, i) => (
      <div key={i} style={{ position: 'absolute', left: ((i * 9301 + 49297) % 233280) / 233280 * 1080, top: (i * 173) % 1900, width: 10 + (i % 4) * 5, height: 10 + (i % 4) * 5, borderRadius: '50%', background: '#fff', opacity: 0.8 }} />
    ))}
    <div style={{ position: 'absolute', top: 150, left: 40, right: 40 }}>
      <T size={92} stroke={13}>¿ESTÁS LISTO PARA</T>
      <T size={128} color="#9cd8ff" stroke={18}>ESTE FRÍO? 🥶</T>
    </div>
    <div style={{ position: 'absolute', left: 110, top: 600, width: 860, height: 760, background: '#fff', borderRadius: 50, border: `12px solid ${LINE}`, overflow: 'hidden', transform: 'rotate(-3deg)' }}>
      <Img src={staticFile('historias/cobertor.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
    <div style={{ position: 'absolute', right: 40, top: 550, width: 250, height: 250, borderRadius: '50%', background: '#E8132B', border: '10px solid #fff', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 74, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }}>-28%</div>
    <div style={{ position: 'absolute', right: 50, top: 1380, background: LINE, borderRadius: 36, padding: '10px 40px', transform: 'rotate(-3deg)', textAlign: 'right' }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 42, color: '#bdbdbd', textDecoration: 'line-through' }}>antes $260</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 130, color: '#FFD400', lineHeight: 1 }}>$185</div>
    </div>
    <Spr src="modelos/argos/asustado" x={230} y={1770} h={350} />
    <Spr src="modelos/laika/asustada" x={560} y={1775} h={330} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1700, height: 240, background: 'linear-gradient(180deg,#9cc5ea,#7fb0de)', borderTop: `10px solid ${LINE}`, borderRadius: '70px 70px 0 0' }} />
  </AbsoluteFill>
);
