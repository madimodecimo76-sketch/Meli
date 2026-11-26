import React from 'react';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  getStaticFiles,
  Audio,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from 'remotion';
import { PAGES, wordStart } from './timing';

const FPS = 30;

const YELLOW = '#FFD400';
const FONT = 'Montserrat, sans-serif';

// Cortes de escena (s), alineados a las pausas de la voz
const CUTS = [0, 4.25, 8.62, 12.39, 16.12, 99];
const sceneAt = (t: number) => CUTS.findIndex((c, i) => t >= c && t < CUTS[i + 1]);

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Encuadre del producto en cada escena: [escala inicial, escala final, origen x%, origen y%]
const FRAMING: [number, number, number, number][] = [
  [1.25, 1.35, 30, 30], // almohadas / noche
  [1.0, 1.12, 55, 60], // cobertor completo
  [1.0, 1.1, 55, 60], // cobertor completo (foto real)
  [1.6, 1.8, 50, 72], // textura macro (foto real)
  [1.15, 1.05, 50, 50],
];

const Pop: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({
  at,
  children,
  style,
  from = 0.4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at * fps, fps, config: { damping: 11, stiffness: 180 } });
  return (
    <div style={{ ...style, opacity: s > 0.01 ? 1 : 0, transform: `${style?.transform ?? ''} scale(${from + (1 - from) * s})` }}>
      {children}
    </div>
  );
};

const Product: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const sc = sceneAt(t);
  if (sc !== 2 && sc !== 3) return null;
  const [s0, s1, ox, oy] = FRAMING[sc];
  const local = (t - CUTS[sc]) / (Math.min(CUTS[sc + 1], 19.8) - CUTS[sc]);
  // golpe de zoom (105–110%) al entrar a cada escena
  const punch = interpolate(t - CUTS[sc], [0, 0.18, 0.5], [1.08, 1.03, 1], clamp);
  const scale = interpolate(local, [0, 1], [s0, s1]) * punch;

  const cold = interpolate(t, [3.9, 4.5], [1, 0], clamp);
  const filter = `saturate(${1 - 0.45 * cold}) brightness(${1 - 0.25 * cold}) hue-rotate(${-12 * cold}deg) sepia(${0.12 * (1 - cold)})`;

  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top: 200,
        width: 960,
        height: 960,
        borderRadius: 44,
        overflow: 'hidden',
        boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
      }}
    >
      <Img
        src={staticFile('cobertor.png')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale})`,
          transformOrigin: `${ox}% ${oy}%`,
          filter,
        }}
      />
      {/* tinte frío de noche */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,40,110,0.55), rgba(10,20,60,0.35))', opacity: cold }} />
      {/* tinte cálido */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(circle at 75% 25%, rgba(255,190,110,0.35), transparent 60%)',
          opacity: 1 - cold,
          mixBlendMode: 'soft-light',
        }}
      />
    </div>
  );
};


// Tomas generadas con IA a pantalla completa: [archivo, escala ini, escala fin, origen x%, origen y%]
const SHOTS: Record<number, [string, number, number, number, number]> = {
  0: ['toma1.png', 1.0, 1.12, 50, 45],
  1: ['toma2.png', 1.12, 1.0, 40, 50],
  4: ['toma4.png', 1.15, 1.22, 60, 50],
};

const hasFile = (name: string) => getStaticFiles().some((f) => f.name === name);

// Si existe public/tomaN.mp4 (clip animado), se usa; si no, la foto tomaN.png con movimiento.
const FullShot: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const sc = sceneAt(t);
  const shot = SHOTS[sc];
  if (!shot) return null;
  const [file, s0, s1, ox, oy] = shot;
  const clip = file.replace('.png', '.mp4');
  const local = (t - CUTS[sc]) / (Math.min(CUTS[sc + 1], 19.8) - CUTS[sc]);
  const punch = interpolate(t - CUTS[sc], [0, 0.18, 0.5], [1.08, 1.03, 1], clamp);
  const useClip = hasFile(clip);
  const scale = (useClip ? 1 : interpolate(local, [0, 1], [s0, s1])) * punch;
  const ty = sc === 4 && !useClip ? -140 : 0;
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: `translateY(${ty}px) scale(${scale})`,
    transformOrigin: `${ox}% ${oy}%`,
  };
  return (
    <AbsoluteFill>
      {useClip ? (
        <Sequence from={Math.round(CUTS[sc] * FPS)} layout="none">
          <OffthreadVideo src={staticFile(clip)} muted style={style} />
        </Sequence>
      ) : (
        <Img src={staticFile(file)} style={style} />
      )}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
    </AbsoluteFill>
  );
};

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cold = interpolate(t, [3.9, 4.5], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <Img
        src={staticFile('cobertor.png')}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(40px) brightness(0.55)', transform: 'scale(1.2)' }}
      />
      <AbsoluteFill style={{ background: '#0d1b3d', opacity: 0.55 * cold }} />
      <AbsoluteFill style={{ background: '#3b2414', opacity: 0.35 * (1 - cold) }} />
    </AbsoluteFill>
  );
};

const Snow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const op = interpolate(t, [3.7, 4.4], [1, 0], clamp);
  if (op <= 0) return null;
  const flakes = Array.from({ length: 46 }, (_, i) => {
    const seed = (i * 9301 + 49297) % 233280;
    const x = (seed / 233280) * 1080;
    const speed = 90 + (i % 7) * 25;
    const size = 6 + (i % 5) * 4;
    const y = ((frame / FPS) * speed + i * 137) % 2000 - 60;
    const drift = Math.sin(frame / 20 + i) * 18;
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: x + drift,
          top: y,
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'white',
          opacity: 0.75,
          filter: 'blur(1px)',
        }}
      />
    );
  });
  return <AbsoluteFill style={{ opacity: op }}>{flakes}</AbsoluteFill>;
};

const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const d = Math.min(...CUTS.slice(1, 5).map((c) => Math.abs(t - c)));
  const op = interpolate(d, [0, 0.12], [0.55, 0], clamp);
  return <AbsoluteFill style={{ background: 'white', opacity: op }} />;
};

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t > 4.3) return null;
  const out = interpolate(t, [3.95, 4.25], [1, 0], clamp);
  return (
    <Pop at={0.05} style={{ position: 'absolute', top: 60, left: 60, right: 120, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          opacity: out,
          background: 'white',
          color: '#0d1b3d',
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 50,
          padding: '18px 30px',
          borderRadius: 22,
          textAlign: 'center',
          lineHeight: 1.15,
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
        }}
      >
        Si te congelas de noche,
        <br />
        mira esto 🥶
      </div>
    </Pop>
  );
};

const chip = (bg: string, color = '#1a1a1a'): React.CSSProperties => ({
  background: bg,
  color,
  fontFamily: FONT,
  fontWeight: 900,
  fontSize: 48,
  padding: '16px 30px',
  borderRadius: 999,
  boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
  letterSpacing: 1,
});

const Features: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t < 4.25 || t > 8.62) return null;
  const items: [string, number][] = [
    ['LIGERO', wordStart('ligero')],
    ['SUAVE', wordStart('suave')],
    ['CALIENTITO', wordStart('calientito')],
  ];
  return (
    <div style={{ position: 'absolute', top: 1100, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 18 }}>
      {items.map(([txt, at]) => (
        <Pop key={txt} at={at}>
          <div style={chip(YELLOW)}>{txt}</div>
        </Pop>
      ))}
    </div>
  );
};

const Star: React.FC<{ fill: number }> = ({ fill }) => (
  <svg width="74" height="74" viewBox="0 0 24 24">
    <defs>
      <linearGradient id={`g${fill}`}>
        <stop offset={`${fill * 100}%`} stopColor={YELLOW} />
        <stop offset={`${fill * 100}%`} stopColor="#d9d9d9" />
      </linearGradient>
    </defs>
    <path
      d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
      fill={`url(#g${fill})`}
    />
  </svg>
);

const Rating: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < 8.62 || t > 12.39) return null;
  const starsStart = wordStart('4.6');
  const p = interpolate(t, [starsStart, starsStart + 1.0], [0, 4.6], clamp);
  const sold = wordStart('5');
  const count = Math.round(interpolate(t, [sold, sold + 0.7], [0, 5000], { ...clamp, easing: Easing.out(Easing.cubic) }));
  return (
    <>
      <Pop at={8.7} style={{ position: 'absolute', top: 240, left: 100 }}>
        <div style={{ ...chip('#ff6a00', 'white'), fontSize: 36, padding: '12px 24px', transform: 'rotate(-6deg)' }}>MÁS VENDIDO</div>
      </Pop>
      <Pop at={starsStart - 0.1} style={{ position: 'absolute', top: 1040, left: 90, right: 90 }}>
        <div
          style={{
            background: 'white',
            borderRadius: 32,
            padding: '24px 30px',
            boxShadow: '0 16px 50px rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            fontFamily: FONT,
          }}
        >
          <div style={{ fontSize: 96, fontWeight: 900, color: '#1a1a1a', lineHeight: 1 }}>{p.toFixed(1)}</div>
          <div>
            <div style={{ display: 'flex' }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} fill={Math.max(0, Math.min(1, p - i))} />
              ))}
            </div>
            <div style={{ fontSize: 38, fontWeight: 800, color: '#333', opacity: t >= sold ? 1 : 0 }}>
              +{count >= 5000 ? '5 mil' : count.toLocaleString('es-MX')} vendidos
            </div>
          </div>
        </div>
      </Pop>
    </>
  );
};

const Offer: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < 12.39 || t > 16.12) return null;
  const pct = wordStart('28%');
  const ship = wordStart('envío');
  return (
    <>
      <Pop at={pct - 0.05} style={{ position: 'absolute', top: 1010, left: 70 }}>
        <div
          style={{
            background: 'white',
            borderRadius: 30,
            padding: '22px 34px',
            fontFamily: FONT,
            boxShadow: '0 16px 50px rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
          }}
        >
          <div>
            <div style={{ fontSize: 36, fontWeight: 700, color: '#888', textDecoration: 'line-through' }}>antes $260</div>
            <div style={{ fontSize: 110, fontWeight: 900, color: '#1a1a1a', lineHeight: 1 }}>$185</div>
          </div>
          <div style={{ ...chip('#e8132b', 'white'), fontSize: 56, borderRadius: 20, padding: '14px 22px' }}>−28%</div>
        </div>
      </Pop>
      <Pop at={ship} from={2.2} style={{ position: 'absolute', top: 250, right: 100, transform: 'rotate(10deg)' }}>
        <div
          style={{
            border: '8px solid #00a650',
            color: '#00a650',
            background: 'rgba(255,255,255,0.95)',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 54,
            padding: '12px 26px',
            borderRadius: 20,
            textAlign: 'center',
            lineHeight: 1.05,
          }}
        >
          ENVÍO
          <br />
          GRATIS
        </div>
      </Pop>
    </>
  );
};

const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < 16.12) return null;
  const bounce = Math.abs(Math.sin((t - 16.12) * 5)) * 26;
  return (
    <Pop at={16.2} style={{ position: 'absolute', top: 1030, left: 70, right: 70, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={{
          background: YELLOW,
          color: '#1a1a1a',
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 58,
          textAlign: 'center',
          padding: '26px 36px',
          borderRadius: 30,
          lineHeight: 1.1,
          boxShadow: '0 16px 50px rgba(0,0,0,0.45)',
        }}
      >
        LINK DE COMPRA
        <br />
        EN LA DESCRIPCIÓN
      </div>
      <svg width="110" height="110" viewBox="0 0 24 24" style={{ marginTop: 10 + bounce }}>
        <path d="M12 3v14m0 0l-6-6m6 6l6-6" stroke="white" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Pop>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const page = PAGES.find((p, i) => t >= p.start - 0.05 && t < (PAGES[i + 1]?.start ?? p.end + 1.2) - 0.05);
  if (!page) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 1400,
        left: 60,
        right: 120,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        columnGap: 30,
        rowGap: 4,
      }}
    >
      {page.words.map((w, i) => {
        const appear = spring({ frame: frame - w.start * fps + 3, fps, durationInFrames: 3 * 1 + 4, config: { damping: 14, stiffness: 260 } });
        const active = t >= w.start && t < w.end + 0.08;
        const spoken = t >= w.start;
        const color = w.key && spoken ? YELLOW : 'white';
        return (
          <span
            key={i}
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 84,
              lineHeight: 1.12,
              color,
              opacity: 1,
              WebkitTextStroke: '14px black',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 18px rgba(0,0,0,0.5)',
              display: 'inline-block',
              transform: `scale(${spoken ? 0.9 + 0.1 * appear + (active ? 0.06 : 0) : 0.9})`,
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

export const CobertorIA: React.FC = () => (
  <AbsoluteFill style={{ background: '#111' }}>
    <Background />
    <FullShot />
    <Product />
    <Snow />
    <Hook />
    <Features />
    <Rating />
    <Offer />
    <Cta />
    <Captions />
    <Flash />
    <Audio src={staticFile('voz.mp3')} />
  </AbsoluteFill>
);
