import React from 'react';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { Shiba } from './Shiba';
import { PAGES } from './words';

export const P_FPS = 30;
export const P_FRAMES = Math.round(21.75 * P_FPS);

const YELLOW = '#FFD400';
const FONT = 'Montserrat, sans-serif';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Cortes de escena, en las pausas reales de la voz
const CUTS = [0, 3.65, 6.5, 11.8, 14.9, 19.72, 99];

// La animación se diseñó sobre la voz anterior; este mapa la estira a los tiempos de la voz de Dora
// (inicio de cada frase en la voz nueva -> el mismo momento en la animación).
const NEW = [0.00,0.20,0.79,2.41,5.55,8.17,10.37,12.03,12.61,15.02,16.45,18.07,20.50,21.75];
const OLD = [0, 0.16, 0.96, 3.76, 6.67, 9.2, 11.81, 14.04, 15.16, 17.64, 19.76, 21.52, 23.84, 25.0];
const warp = (tReal: number) => interpolate(tReal, NEW, OLD, clamp);
const useT = () => warp(useCurrentFrame() / P_FPS);
const blinkAt = (t: number, every = 2.7, offset = 0) => ((t + offset) % every) < 0.12;

const Pop: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({
  at,
  children,
  style,
  from = 0.3,
}) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: (useT() - at) * fps, fps, config: { damping: 10, stiffness: 190 } });
  return (
    <div style={{ ...style, opacity: s > 0.01 ? 1 : 0, transform: `${style?.transform ?? ''} scale(${from + (1 - from) * s})` }}>
      {children}
    </div>
  );
};

const Pill: React.FC<{ bg: string; color?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  bg,
  color = '#1a1a1a',
  size = 48,
  children,
  style,
}) => (
  <div
    style={{
      background: bg,
      color,
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: size,
      padding: '14px 28px',
      borderRadius: 999,
      boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

// Copos de nieve
const Snow: React.FC<{ n?: number; area?: React.CSSProperties; speed?: number }> = ({ n = 40, area, speed = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', overflow: 'hidden', ...(area ?? { inset: 0 }) }}>
      {Array.from({ length: n }, (_, i) => {
        const x = ((i * 9301 + 49297) % 233280) / 233280;
        const sp = (70 + (i % 7) * 22) * speed;
        const size = 6 + (i % 5) * 4;
        const y = ((frame / P_FPS) * sp + i * 137) % 2000 - 40;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `calc(${x * 100}% + ${Math.sin(frame / 18 + i) * 14}px)`,
              top: y,
              width: size,
              height: size,
              borderRadius: '50%',
              background: 'white',
              opacity: 0.85,
            }}
          />
        );
      })}
    </div>
  );
};

/* ---------------- Escena 1 · El frío ---------------- */
const Escena1: React.FC = () => {
  const t = useT();
  const shiver = Math.sin(t * 70) * 5;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#1b2850 0%,#2b3f78 70%,#3a3366 70%,#2c2752 100%)' }}>
      {/* ventana */}
      <div
        style={{
          position: 'absolute',
          left: 590,
          top: 260,
          width: 380,
          height: 470,
          background: 'linear-gradient(180deg,#0c1533,#1d2e63)',
          border: '18px solid #e9eef8',
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 14, background: '#e9eef8', transform: 'translateX(-50%)' }} />
        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 14, background: '#e9eef8' }} />
        <div style={{ position: 'absolute', right: 40, top: 40, width: 70, height: 70, borderRadius: '50%', background: '#fdf3c8', opacity: 0.9 }} />
        <Snow n={26} speed={1.4} />
      </div>
      {/* cojín */}
      <div style={{ position: 'absolute', left: 120, top: 1170, width: 840, height: 190, borderRadius: '50%', background: '#7d5ba6' }} />
      <div style={{ position: 'absolute', left: 170, top: 1150, width: 740, height: 140, borderRadius: '50%', background: '#9472bd' }} />
      {/* perrito temblando */}
      <div style={{ position: 'absolute', left: 90, top: 520, width: 900, height: 800 }}>
        <Shiba expr="frio" shiverX={shiver} icicle={interpolate(t, [0.2, 1.6], [0, 1], clamp)} tail={-8} blink={blinkAt(t, 2.4)} />
      </div>
      {/* vaho */}
      {[0, 1, 2].map((i) => {
        const p = ((t + i * 0.45) % 1.35) / 1.35;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 520 + p * 60,
              top: 880 - p * 160,
              width: 50 + p * 70,
              height: 36 + p * 50,
              borderRadius: '50%',
              background: 'white',
              opacity: 0.55 * (1 - p),
              filter: 'blur(4px)',
            }}
          />
        );
      })}
      <Snow n={20} speed={0.7} />
      <Pop at={0.05} style={{ position: 'absolute', top: 90, left: 60, right: 120, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            background: 'white',
            color: '#1b2850',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 50,
            padding: '18px 30px',
            borderRadius: 22,
            textAlign: 'center',
            lineHeight: 1.15,
          }}
        >
          POV: Argos ya no
          <br />
          aguanta el frío 🥶
        </div>
      </Pop>
    </AbsoluteFill>
  );
};

/* ---------------- Celular reutilizable ---------------- */
const SearchBar: React.FC<{ text: string; caret?: boolean; scale?: number }> = ({ text, caret, scale = 1 }) => (
  <div style={{ background: '#FFE14D', padding: `${22 * scale}px ${22 * scale}px` }}>
    <div
      style={{
        background: 'white',
        borderRadius: 999,
        padding: `${14 * scale}px ${24 * scale}px`,
        display: 'flex',
        alignItems: 'center',
        gap: 14 * scale,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 34 * scale,
        color: text ? '#222' : '#999',
      }}
    >
      <svg width={34 * scale} height={34 * scale} viewBox="0 0 24 24">
        <circle cx="10" cy="10" r="6.5" stroke="#777" strokeWidth="2.5" fill="none" />
        <path d="M15 15l5 5" stroke="#777" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span>
        {text || 'Buscar productos…'}
        {caret ? <span style={{ color: '#3483FA' }}>|</span> : null}
      </span>
    </div>
  </div>
);

/* ---------------- Escena 2 · Agarra el celular ---------------- */
const Escena2: React.FC = () => {
  const t = useT();
  const word = 'sudaderas';
  const n = Math.floor(interpolate(t, [4.2, 5.4], [0, word.length], clamp));
  const typing = t > 4.2 && t < 5.6;
  const bob = Math.sin(t * 9) * (typing ? 6 : 0);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #4a3d73 0%, #241d3d 75%)' }}>
      <div style={{ position: 'absolute', left: 90, top: 140, width: 900, height: 820 }}>
        <Shiba expr={t > 5.4 ? 'sorprendido' : 'decidido'} blink={blinkAt(t, 2.2, 0.6)} tail={Math.sin(t * 6) * 10} />
      </div>
      {/* brillo de la pantalla en la cara */}
      <div
        style={{
          position: 'absolute',
          left: 240,
          top: 360,
          width: 600,
          height: 500,
          background: 'radial-gradient(circle, rgba(255,240,170,0.35), transparent 65%)',
        }}
      />
      {/* celular */}
      <div
        style={{
          position: 'absolute',
          left: 300,
          top: 860,
          width: 480,
          height: 700,
          borderRadius: 56,
          background: '#16161c',
          padding: 18,
          transform: `rotate(-4deg) translateY(${bob}px)`,
          boxShadow: '0 30px 70px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden', background: '#f3f3f3' }}>
          <SearchBar text={word.slice(0, n)} caret={Math.floor(t * 3) % 2 === 0} scale={0.9} />
          {t > 5.5 &&
            [0, 1, 2].map((i) => (
              <div key={i} style={{ display: 'flex', gap: 16, padding: '22px 22px 0', opacity: interpolate(t, [5.5 + i * 0.12, 5.7 + i * 0.12], [0, 1], clamp) }}>
                <div style={{ width: 120, height: 120, borderRadius: 16, background: '#dcdcdc' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 22, borderRadius: 8, background: '#d6d6d6', marginBottom: 12 }} />
                  <div style={{ height: 22, width: '60%', borderRadius: 8, background: '#e2e2e2' }} />
                </div>
              </div>
            ))}
        </div>
      </div>
      {/* patitas sosteniendo el celular */}
      <div style={{ position: 'absolute', left: 250, top: 1180 + bob, width: 110, height: 150, borderRadius: 60, background: '#F0A45D', transform: 'rotate(-12deg)' }} />
      <div style={{ position: 'absolute', left: 725, top: 1150 + bob, width: 110, height: 150, borderRadius: 60, background: '#F0A45D', transform: 'rotate(8deg)' }} />
      <div style={{ position: 'absolute', left: 262, top: 1170 + bob, width: 86, height: 60, borderRadius: 40, background: '#FFF3E2', transform: 'rotate(-12deg)' }} />
      <div style={{ position: 'absolute', left: 737, top: 1140 + bob, width: 86, height: 60, borderRadius: 40, background: '#FFF3E2', transform: 'rotate(8deg)' }} />
    </AbsoluteFill>
  );
};

/* ---------------- Escena 3 · Encuentra las sudaderas ---------------- */
const Escena3: React.FC = () => {
  const t = useT();
  const tap = interpolate(t, [10.6, 10.9, 11.1], [0, 1, 0.85], clamp);
  const pressed = t > 10.88 && t < 11.05;
  const bought = t > 10.95;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#FFF6D6,#FFE7A3)' }}>
      {/* perrito asomándose detrás del celular */}
      <div style={{ position: 'absolute', left: -150, top: 820, width: 560, height: 520, transform: 'rotate(12deg)' }}>
        <Shiba expr={t > 9.4 ? 'enamorado' : 'sorprendido'} tail={Math.sin(t * 10) * 18} blink={blinkAt(t, 2.5, 1)} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 250,
          top: 120,
          width: 760,
          height: 1220,
          borderRadius: 70,
          background: '#16161c',
          padding: 20,
          boxShadow: '0 30px 80px rgba(120,80,0,0.35)',
        }}
      >
        <div style={{ width: '100%', height: '100%', borderRadius: 52, overflow: 'hidden', background: 'white', position: 'relative' }}>
          <SearchBar text="sudaderas" />
          <div style={{ position: 'relative', margin: '10px 30px 0', height: 560, borderRadius: 20, overflow: 'hidden', background: '#f6f6f6' }}>
            <Img src={staticFile('perrito/sudaderas.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div style={{ padding: '18px 34px 0', fontFamily: FONT }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: '#333', lineHeight: 1.25 }}>Paquete De 2 Sudaderas Hoodie Capucha Felpa Gruesa</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#999', textDecoration: 'line-through', marginTop: 10 }}>$700</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
              <div style={{ fontSize: 64, fontWeight: 900, color: '#222' }}>$367.63</div>
              <div style={{ fontSize: 34, fontWeight: 800, color: '#00a650' }}>47% OFF</div>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#00a650' }}>Envío gratis</div>
          </div>
          <div
            style={{
              position: 'absolute',
              left: 34,
              right: 34,
              bottom: 34,
              height: 96,
              borderRadius: 18,
              background: bought ? '#00a650' : '#3483FA',
              color: 'white',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${pressed ? 0.94 : 1})`,
            }}
          >
            {bought ? '¡Comprado! ✓' : 'Comprar ahora'}
          </div>
        </div>
      </div>
      {/* etiquetas al ritmo de la voz */}
      <Pop at={7.44} style={{ position: 'absolute', left: 60, top: 330, transform: 'rotate(-6deg)' }}>
        <Pill bg={YELLOW}>Paquete de 2</Pill>
      </Pop>
      <Pop at={8.36} style={{ position: 'absolute', right: 30, top: 470, transform: 'rotate(5deg)' }}>
        <Pill bg="white">Felpa gruesa</Pill>
      </Pop>
      <Pop at={8.8} style={{ position: 'absolute', left: 80, top: 600, transform: 'rotate(-3deg)' }}>
        <Pill bg="white">Con capucha</Pill>
      </Pop>
      <Pop at={9.44} from={2.2} style={{ position: 'absolute', right: 40, top: 150, transform: 'rotate(10deg)' }}>
        <div
          style={{
            width: 220,
            height: 220,
            borderRadius: '50%',
            background: '#e8132b',
            color: 'white',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 72,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 14px 40px rgba(0,0,0,0.3)',
            border: '8px solid white',
          }}
        >
          −47%
        </div>
      </Pop>
      {/* patita que toca "Comprar" */}
      <div
        style={{
          position: 'absolute',
          left: 560,
          top: interpolate(tap, [0, 1], [1950, 1160]),
          width: 130,
          height: 260,
          borderRadius: 65,
          background: '#F0A45D',
        }}
      >
        <div style={{ position: 'absolute', left: 14, top: 6, width: 102, height: 70, borderRadius: 50, background: '#FFF3E2' }} />
      </div>
      {bought && (
        <Pop at={10.95} style={{ position: 'absolute', left: 0, right: 0, top: 620, display: 'flex', justifyContent: 'center' }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 90, color: YELLOW, WebkitTextStroke: '10px #1a1a1a', paintOrder: 'stroke fill', transform: 'rotate(-6deg)' }}>
            ¡CHA-CHING!
          </div>
        </Pop>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- Escena 4 · Le llega ---------------- */
const Escena4: React.FC = () => {
  const t = useT();
  if (t < 13.3) {
    const day = 1 + Math.floor(interpolate(t, [12.4, 13.25], [0, 3.99], clamp));
    const flip = ((t - 12.4) * 4.7) % 1;
    return (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#bfe3ff,#e8f5ff)', alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: 360, width: 600, height: 640, borderRadius: 40, background: 'white', boxShadow: '0 30px 70px rgba(0,60,120,0.25)', overflow: 'hidden' }}>
          <div style={{ height: 160, background: '#e8132b', color: 'white', fontFamily: FONT, fontWeight: 900, fontSize: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            DICIEMBRE
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 320,
              color: '#222',
              textAlign: 'center',
              lineHeight: '480px',
              transform: t > 12.4 ? `rotateX(${flip * 70}deg)` : undefined,
              transformOrigin: 'top',
            }}
          >
            {day}
          </div>
        </div>
        <Pop at={11.92} from={2.4} style={{ position: 'absolute', top: 1060, transform: 'rotate(-8deg)' }}>
          <div
            style={{
              border: '10px solid #00a650',
              color: '#00a650',
              background: 'rgba(255,255,255,0.95)',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 76,
              padding: '10px 34px',
              borderRadius: 24,
            }}
          >
            ENVÍO GRATIS
          </div>
        </Pop>
      </AbsoluteFill>
    );
  }
  const shake = t > 14.04 && t < 14.8 ? Math.sin(t * 90) * 8 : 0;
  const boxY = interpolate(t, [13.3, 13.55], [-700, 0], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const dogX = interpolate(t, [14.25, 14.6], [-700, 40], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#F6E7D0 0%,#F6E7D0 72%,#D8B48A 72%,#C99E72 100%)' }}>
      {/* puerta */}
      <div style={{ position: 'absolute', left: 300, top: 260, width: 480, height: 1150, background: '#8B5A3C', borderRadius: '20px 20px 0 0', border: '20px solid #6d4329', transform: `translateX(${shake}px)` }}>
        <div style={{ position: 'absolute', left: 40, top: 60, right: 40, height: 380, border: '10px solid #7a4c31', borderRadius: 14 }} />
        <div style={{ position: 'absolute', left: 40, top: 500, right: 40, height: 460, border: '10px solid #7a4c31', borderRadius: 14 }} />
        <div style={{ position: 'absolute', right: 40, top: 560, width: 44, height: 44, borderRadius: '50%', background: '#F5C542' }} />
      </div>
      {/* tapete */}
      <div style={{ position: 'absolute', left: 260, top: 1410, width: 560, height: 70, borderRadius: 14, background: '#a33b3b' }} />
      {/* caja */}
      <div style={{ position: 'absolute', left: 400, top: 1150 + boxY, width: 300, height: 270, background: '#C98F55', borderRadius: 10, boxShadow: '0 18px 30px rgba(0,0,0,0.2)' }}>
        <div style={{ position: 'absolute', left: 125, top: 0, width: 50, height: '100%', background: '#e8c38f' }} />
        <div style={{ position: 'absolute', left: 30, bottom: 30, fontFamily: FONT, fontWeight: 900, fontSize: 26, color: '#7a4c25' }}>FRÁGIL ↑</div>
      </div>
      {/* perrito llega corriendo */}
      <div style={{ position: 'absolute', left: dogX, top: 1020, width: 470, height: 440 }}>
        <Shiba expr="sorprendido" tail={Math.sin(t * 16) * 22} />
      </div>
      {t > 14.04 && (
        <Pop at={14.04} from={0.2} style={{ position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center' }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 108, color: YELLOW, WebkitTextStroke: '14px #1a1a1a', paintOrder: 'stroke fill', transform: `rotate(-5deg) translateX(${shake}px)` }}>
            ¡DING DONG!
          </div>
        </Pop>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- Fondo de sala cálida ---------------- */
const Sala: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg,#FFE3C2 0%,#FFD9B0 74%,#E0B48A 74%,#CFA174 100%)' }}>
    {/* lámpara */}
    <div style={{ position: 'absolute', left: 90, top: 520, width: 18, height: 760, background: '#5b4636' }} />
    <div style={{ position: 'absolute', left: 10, top: 440, width: 180, height: 140, background: '#FFF1C9', clipPath: 'polygon(20% 0,80% 0,100% 100%,0 100%)' }} />
    <div style={{ position: 'absolute', left: -120, top: 360, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,230,150,0.55), transparent 70%)' }} />
    {children}
  </AbsoluteFill>
);

const Hearts: React.FC<{ from: number; x: number; y: number }> = ({ from, x, y }) => {
  const t = useT();
  if (t < from) return null;
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const p = ((t - from + i * 0.4) % 1.6) / 1.6;
        return (
          <div key={i} style={{ position: 'absolute', left: x + Math.sin(i * 2 + p * 6) * 60 + i * 50, top: y - p * 300, fontSize: 70, opacity: 1 - p }}>
            ❤️
          </div>
        );
      })}
    </>
  );
};

// Su humano (silueta plana) con la sudadera negra
const Humano: React.FC = () => {
  const SKIN = '#D29A78';
  const SKIN_D = '#B97F5E';
  const HAIR = '#231713';
  const INK = '#2a1d17';
  return (
    <svg viewBox="0 0 400 700" width="100%" height="100%">
      {/* sudadera negra */}
      <path d="M40 700 Q30 420 200 392 Q370 420 360 700 Z" fill="#1d1d1f" />
      <path d="M108 424 Q200 340 292 424 Q262 476 200 476 Q138 476 108 424 Z" fill="#2b2b2e" />
      <path d="M184 476 L178 566 M216 476 L222 566" stroke="#d9d9d9" strokeWidth={6} strokeLinecap="round" />
      <circle cx={178} cy={570} r={6} fill="#bdbdbd" />
      <circle cx={222} cy={570} r={6} fill="#bdbdbd" />
      <path d="M120 606 L280 606 L296 684 L104 684 Z" fill="#2b2b2e" />
      {/* cuello */}
      <path d="M168 330 L232 330 L236 404 Q200 420 164 404 Z" fill={SKIN_D} />
      {/* orejas */}
      <ellipse cx={92} cy={262} rx={20} ry={30} fill={SKIN} />
      <ellipse cx={308} cy={262} rx={20} ry={30} fill={SKIN} />
      <path d="M90 250 Q100 262 92 276" stroke={SKIN_D} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M310 250 Q300 262 308 276" stroke={SKIN_D} strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* cara: mandíbula más marcada */}
      <path d="M96 210 Q96 130 200 126 Q304 130 304 210 L300 290 Q290 350 236 372 Q200 384 164 372 Q110 350 100 290 Z" fill={SKIN} />
      {/* barba de pocos días */}
      <path d="M112 300 Q122 352 168 370 Q200 382 232 370 Q278 352 288 300 Q270 340 236 350 Q200 360 164 350 Q130 340 112 300 Z" fill="#7a5a48" opacity={0.35} />
      {/* cabello corto con volumen */}
      <path d="M90 232 Q80 120 160 96 Q230 76 290 110 Q326 140 310 232 Q300 180 270 160 Q230 176 180 168 Q130 168 108 196 Q96 210 90 232 Z" fill={HAIR} />
      <path d="M150 104 Q196 86 248 98 Q216 112 176 126 Z" fill="#3a2820" />
      {/* cejas */}
      <path d="M128 222 Q152 208 178 218" stroke={HAIR} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M222 218 Q248 208 272 222" stroke={HAIR} strokeWidth={10} fill="none" strokeLinecap="round" />
      {/* ojos */}
      <ellipse cx={154} cy={252} rx={20} ry={13} fill="#fff" />
      <ellipse cx={246} cy={252} rx={20} ry={13} fill="#fff" />
      <circle cx={156} cy={253} r={10} fill="#5a3a26" />
      <circle cx={248} cy={253} r={10} fill="#5a3a26" />
      <circle cx={156} cy={253} r={5} fill={INK} />
      <circle cx={248} cy={253} r={5} fill={INK} />
      <circle cx={160} cy={249} r={3} fill="#fff" />
      <circle cx={252} cy={249} r={3} fill="#fff" />
      <path d="M133 246 Q154 234 176 246" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M224 246 Q246 234 268 246" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* nariz */}
      <path d="M200 258 Q194 290 186 300 Q198 310 214 300" stroke={SKIN_D} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* sonrisa con dientes */}
      <path d="M160 322 Q200 362 240 322 Q200 336 160 322 Z" fill="#7a2f2a" />
      <path d="M166 324 Q200 336 234 324 Q228 334 200 336 Q172 334 166 324 Z" fill="#fff" />
      <path d="M156 318 Q200 362 244 318" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* mejillas */}
      <ellipse cx={126} cy={300} rx={18} ry={9} fill="#E8837A" opacity={0.35} />
      <ellipse cx={274} cy={300} rx={18} ry={9} fill="#E8837A" opacity={0.35} />
    </svg>
  );
};

/* ---------------- Escena 5 · Calientito ---------------- */
const Escena5: React.FC = () => {
  const t = useT();
  const humanX = interpolate(t, [15.95, 16.35], [500, 0], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  return (
    <Sala>
      <div style={{ position: 'absolute', right: -60 - humanX, top: 640, width: 520, height: 900 }}>
        <Humano />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 720, width: 700, height: 660 }}>
        <Shiba hoodie expr={t > 16.9 ? 'enamorado' : 'alegre'} tail={Math.sin(t * 14) * 25} headTilt={Math.sin(t * 3) * 4} />
      </div>
      <Hearts from={15.2} x={260} y={760} />
      <Pop at={15.0} style={{ position: 'absolute', left: 60, top: 120 }}>
        <div style={{ background: 'white', borderRadius: 30, padding: '20px 30px', boxShadow: '0 14px 40px rgba(0,0,0,0.2)', fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 20 }}>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#999', textDecoration: 'line-through' }}>antes $700</div>
            <div style={{ fontSize: 86, fontWeight: 900, color: '#1a1a1a', lineHeight: 1 }}>$367.63</div>
          </div>
          <Pill bg="#e8132b" color="white" size={46} style={{ borderRadius: 18 }}>
            −47%
          </Pill>
        </div>
      </Pop>
      <Pop at={17.64} style={{ position: 'absolute', left: 60, top: 400 }}>
        <Pill bg={YELLOW} size={52}>
          ★ 4.6 · +10 mil vendidos
        </Pill>
      </Pop>
    </Sala>
  );
};

/* ---------------- Escena 6 · Cierre ---------------- */
const Escena6: React.FC = () => {
  const t = useT();
  const bounce = Math.abs(Math.sin((t - 19.72) * 5)) * 24;
  return (
    <Sala>
      <div style={{ position: 'absolute', left: 150, top: 200, width: 780, height: 740 }}>
        <Shiba hoodie pointDown expr={Math.floor(t * 1.2) % 3 === 0 ? 'guino' : 'feliz'} tail={Math.sin(t * 14) * 25} />
      </div>
      <Pop at={19.76} style={{ position: 'absolute', left: 70, right: 70, top: 960, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div
          style={{
            background: YELLOW,
            color: '#1a1a1a',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 58,
            textAlign: 'center',
            padding: '22px 36px',
            borderRadius: 30,
            lineHeight: 1.1,
            boxShadow: '0 16px 50px rgba(0,0,0,0.25)',
          }}
        >
          LINK DE COMPRA
          <br />
          EN LA DESCRIPCIÓN
        </div>
        <svg width="90" height="90" viewBox="0 0 24 24" style={{ marginTop: 4 + bounce }}>
          <path d="M12 3v14m0 0l-6-6m6 6l6-6" stroke="#1a1a1a" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Pop>
      <Pop at={21.52} style={{ position: 'absolute', left: 60, right: 120, top: 1580, display: 'flex', justifyContent: 'center' }}>
        <Pill bg="#00a650" color="white" size={40}>
          🚚 Envío a todo México con Mercado Libre
        </Pill>
      </Pop>
    </Sala>
  );
};

/* ---------------- Subtítulos palabra por palabra ---------------- */
const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const idx = PAGES.findIndex((p, i) => t >= p[0].start - 0.05 && t < (PAGES[i + 1]?.[0].start ?? p[p.length - 1].end + 1.2) - 0.05);
  if (idx < 0) return null;
  const page = PAGES[idx];
  return (
    <div style={{ position: 'absolute', top: 1400, left: 60, right: 120, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 36, rowGap: 4 }}>
      {page.map((w, i) => {
        const spoken = t >= w.start;
        const active = spoken && t < w.end + 0.08;
        const pop = spring({ frame: frame - w.start * fps + 2, fps, durationInFrames: 7, config: { damping: 14, stiffness: 260 } });
        return (
          <span
            key={i}
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 84,
              lineHeight: 1.12,
              color: w.key && spoken ? YELLOW : 'white',
              WebkitTextStroke: '14px black',
              paintOrder: 'stroke fill',
              display: 'inline-block',
              transform: `scale(${spoken ? 0.9 + 0.1 * pop + (active ? 0.06 : 0) : 0.9})`,
              transformOrigin: 'left bottom',
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

const Flash: React.FC = () => {
  const t = useT();
  const d = Math.min(...CUTS.slice(1, 6).map((c) => Math.abs(t - c)), Math.abs(t - 13.3));
  return <AbsoluteFill style={{ background: 'white', opacity: interpolate(d, [0, 0.1], [0.6, 0], clamp) }} />;
};

const SCENES = [Escena1, Escena2, Escena3, Escena4, Escena5, Escena6];

export const Perrito: React.FC = () => {
  const t = useT();
  const sc = CUTS.findIndex((c, i) => t >= c && t < CUTS[i + 1]);
  const Scene = SCENES[sc];
  const punch = interpolate(t - CUTS[sc], [0, 0.18, 0.45], [1.06, 1.02, 1], clamp);
  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <Scene />
      </AbsoluteFill>
      <Captions />
      <Flash />
      <Audio src={staticFile('perrito/voz.wav')} />
    </AbsoluteFill>
  );
};
