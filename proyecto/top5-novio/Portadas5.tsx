import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Spr } from '../personajes/Modelos';

const FONT = 'Montserrat, sans-serif';
const LINE = '#40171b';

// Portada de cada corto: gancho grande, foto del producto, Argos disfrazado del tipo de novio y precio
export const PORTADAS: Record<string, { tipo: string; foto: string; precio: string; desc: string; argos: string; acc?: string; color: string; fondo: [string, string] }> = {
  n5: { tipo: 'SIN PILA 🪫', foto: 'pila_f2', precio: '$183', desc: '-26%', argos: 'argos-hoja/triste', color: '#2fb36b', fondo: ['#e9fbf1', '#9fe0bd'] },
  n4: { tipo: 'OFICINISTA 💼', foto: 'organizador_f1', precio: '$185', desc: '-48%', argos: 'argos-hoja/de-pie', acc: 'traje', color: '#3d7bd9', fondo: ['#eaf1ff', '#a9c4f2'] },
  n3: { tipo: 'CANSADO 😮‍💨', foto: 'masajeador_f1', precio: '$568', desc: '-41%', argos: 'modelos/argos/triste', color: '#e0559a', fondo: ['#ffeef6', '#f2a9cc'] },
  n2: { tipo: 'NOSTÁLGICO 📼', foto: 'lego_f2', precio: '$490', desc: '-27%', argos: 'argos-hoja/feliz', acc: 'lentes', color: '#f39a1e', fondo: ['#fff4e3', '#f2c983'] },
  n1: { tipo: 'GAMER 🎮', foto: 'play_f2', precio: '$1,234', desc: '-17%', argos: 'argos-hoja/enojado', acc: 'audifonos', color: '#e8132b', fondo: ['#ffeef0', '#f2a3ac'] },
};

const Texto: React.FC<{ children: React.ReactNode; size: number; color?: string; stroke?: number; style?: React.CSSProperties }> = ({ children, size, color = '#fff', stroke = 16, style }) => (
  <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color, WebkitTextStroke: `${stroke}px ${LINE}`, paintOrder: 'stroke fill', lineHeight: 1.02, textAlign: 'center', ...style }}>{children}</div>
);

export const PortadaCorto: React.FC<{ k: string; Personaje: React.FC<{ src: string; x: number; y: number; h: number; acc?: any[] }> }> = ({ k, Personaje }) => {
  const p = PORTADAS[k];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${p.fondo[0]}, ${p.fondo[1]})` }}>
      <div style={{ position: 'absolute', top: 150, left: 40, right: 40 }}>
        <Texto size={80} color="#fff" stroke={11} style={{ lineHeight: 1.12 }}>EL REGALO PERFECTO PARA TU NOVIO</Texto>
        <Texto size={130} color={p.color} stroke={20} style={{ marginTop: 18 }}>{p.tipo}</Texto>
      </div>
      <div style={{ position: 'absolute', left: 110, top: 640, width: 860, height: 760, background: '#fff', borderRadius: 50, border: `12px solid ${LINE}`, overflow: 'hidden', transform: 'rotate(-3deg)' }}>
        <Img src={staticFile(`top5/${p.foto}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ position: 'absolute', right: 40, top: 590, width: 250, height: 250, borderRadius: '50%', background: '#E8132B', border: '10px solid #fff', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 74, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }}>{p.desc}</div>
      <div style={{ position: 'absolute', right: 60, top: 1420, background: LINE, borderRadius: 36, padding: '10px 40px', transform: 'rotate(-3deg)' }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 130, color: '#FFD400' }}>{p.precio}</div>
      </div>
      <Personaje src={p.argos} x={250} y={1880} h={560} acc={p.acc ? [p.acc, ...(p.acc === 'traje' ? ['corbata'] : [])] : []} />
      <Spr src="laika-perfil/saluda" x={830} y={1890} h={330} />
    </AbsoluteFill>
  );
};

// Miniatura de YouTube (1280x720) del video largo
export const MiniaturaTop5: React.FC<{ Personaje: React.FC<{ src: string; x: number; y: number; h: number; acc?: any[] }> }> = ({ Personaje }) => {
  const fotos = ['pila_f2', 'organizador_f1', 'masajeador_f1', 'lego_f2', 'play_f2'];
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 60% 40%, #d8324a, #6b0f1d)' }}>
      {fotos.map((f, i) => (
        <div key={f} style={{ position: 'absolute', left: 560 + (i % 3) * 235 - (i > 2 ? -118 : 0), top: 70 + Math.floor(i / 3) * 250, width: 215, height: 215, background: '#fff', borderRadius: 26, border: `7px solid ${LINE}`, overflow: 'hidden', transform: `rotate(${(i % 2 ? 4 : -4)}deg)` }}>
          <Img src={staticFile(`top5/${f}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', left: 6, top: 4, fontFamily: FONT, fontWeight: 900, fontSize: 54, color: '#FFD400', WebkitTextStroke: `9px ${LINE}`, paintOrder: 'stroke fill' }}>#{5 - i}</div>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 30, top: 40, width: 560 }}>
        <Texto size={150} color="#FFD400" stroke={18} style={{ textAlign: 'left' }}>TOP 5</Texto>
        <Texto size={60} stroke={12} style={{ textAlign: 'left', marginTop: 6, lineHeight: 1.1 }}>REGALOS PARA TU NOVIO 🎄</Texto>
      </div>
      <Personaje src="argos-perfil/saluda" x={150} y={740} h={300} acc={['santa']} />
      <Spr src="laika-perfil/celebra" x={400} y={740} h={290} />
    </AbsoluteFill>
  );
};
