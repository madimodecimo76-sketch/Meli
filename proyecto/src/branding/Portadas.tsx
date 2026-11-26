import React from 'react';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Composition, Img, staticFile } from 'remotion';
import { Shiba } from '../perrito/Shiba';
import { Fondo } from './Branding';

const FONT = 'Montserrat, sans-serif';

type P = {
  titulo: [string, string];
  foto: string;
  precio: string;
  antes: string;
  descuento: string;
  shiba: Partial<React.ComponentProps<typeof Shiba>>;
};

// Portada 1080x1920. Lo importante va entre y≈285 y y≈1635 (recorte 4:5 de la cuadrícula del perfil).
const Portada: React.FC<P> = ({ titulo, foto, precio, antes, descuento, shiba }) => (
  <AbsoluteFill style={{ fontFamily: FONT }}>
    <Fondo w={1080} h={1920} />
    {/* título */}
    <div style={{ position: 'absolute', top: 300, left: 40, right: 40, textAlign: 'center', lineHeight: 1.02 }}>
      <div style={{ fontSize: 92, fontWeight: 900, color: 'white', WebkitTextStroke: '16px #1a1a1a', paintOrder: 'stroke fill' }}>{titulo[0]}</div>
      <div style={{ fontSize: 92, fontWeight: 900, color: '#E8132B', WebkitTextStroke: '16px #1a1a1a', paintOrder: 'stroke fill' }}>{titulo[1]}</div>
    </div>
    {/* foto real del producto */}
    <div
      style={{
        position: 'absolute',
        left: 250,
        top: 560,
        width: 760,
        height: 760,
        background: 'white',
        borderRadius: 48,
        overflow: 'hidden',
        boxShadow: '0 26px 70px rgba(0,0,0,0.3)',
        transform: 'rotate(3deg)',
        border: '10px solid white',
      }}
    >
      <Img src={staticFile(foto)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
    </div>
    {/* descuento */}
    <div
      style={{
        position: 'absolute',
        right: 30,
        top: 520,
        width: 230,
        height: 230,
        borderRadius: '50%',
        background: '#E8132B',
        border: '10px solid white',
        color: 'white',
        fontWeight: 900,
        fontSize: 72,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: 'rotate(12deg)',
        boxShadow: '0 14px 40px rgba(0,0,0,0.3)',
      }}
    >
      {descuento}
    </div>
    {/* Argos */}
    <div style={{ position: 'absolute', left: -40, top: 1040, width: 600, height: 580 }}>
      <Shiba {...shiba} />
    </div>
    {/* precio */}
    <div
      style={{
        position: 'absolute',
        right: 50,
        top: 1330,
        background: '#1a1a1a',
        borderRadius: 34,
        padding: '18px 34px',
        textAlign: 'right',
        boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
        transform: 'rotate(-3deg)',
      }}
    >
      <div style={{ fontSize: 36, fontWeight: 700, color: '#bdbdbd', textDecoration: 'line-through' }}>antes {antes}</div>
      <div style={{ fontSize: 120, fontWeight: 900, color: '#FFD400', lineHeight: 1 }}>{precio}</div>
    </div>
  </AbsoluteFill>
);

const LISTA: { id: string; p: P }[] = [
  { id: 'PortadaSudaderas', p: { titulo: ['¡ARGOS YA NO', 'PASA FRÍO!'], foto: 'perrito/sudaderas.png', precio: '$367.63', antes: '$700', descuento: '−47%', shiba: { hoodie: true, expr: 'alegre' } } },
  { id: 'PortadaCobertor', p: { titulo: ['ARGOS VS.', 'LA COBIJA 😵'], foto: 'historias/cobertor.png', precio: '$185', antes: '$260', descuento: '−28%', shiba: { expr: 'sorprendido' } } },
  { id: 'PortadaArbol', p: { titulo: ['¡ARGOS DECORÓ', 'LA NAVIDAD!'], foto: 'historias/arbol.png', precio: '$298', antes: '$998', descuento: '−70%', shiba: { santaHat: true, expr: 'alegre' } } },
  { id: 'PortadaBotas', p: { titulo: ['¡ADIÓS ZAPATOS', 'DE QUESO! 🧀'], foto: 'historias/botas.png', precio: '$566.25', antes: '$1,239', descuento: '−54%', shiba: { expr: 'enamorado' } } },
  { id: 'PortadaOttocast', p: { titulo: ['ARGOS, COPILOTO', 'SIN CABLES'], foto: 'historias/ottocast.png', precio: '$450.92', antes: '$1,072', descuento: '−57%', shiba: { sunglasses: true, expr: 'feliz' } } },
];

export const PortadasVideos: React.FC = () => (
  <>
    {LISTA.map(({ id, p }) => (
      <Composition key={id} id={id} component={() => <Portada {...p} />} durationInFrames={1} fps={30} width={1080} height={1920} />
    ))}
  </>
);
