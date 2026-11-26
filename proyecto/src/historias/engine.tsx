import React from 'react';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Shiba } from '../perrito/Shiba';

export const FPS = 30;
export const YELLOW = '#FFD400';
export const FONT = 'Montserrat, sans-serif';
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type Guion = {
  titulo: string;
  gancho: string;
  producto: string;
  bloques: [string, string][];
  claves: string[];
  precio: string;
  antes: string;
  descuento: string;
  rating: string;
  vendidos: string;
  chips: string[];
};
export type Frase = { texto: string; inicio: number; fin: number };
export type Word = { text: string; start: number; end: number; key: boolean };

const norm = (w: string) => w.toLowerCase().replace(/[¡!¿?.,:…]/g, '');
const SP: Record<string, string> = { '2': 'dos', '3': 'tres', '5': 'cinco', '10': 'diez', '1.3': 'uno punto tres', '4.6': 'cuatro punto seis', '4.7': 'cuatro punto siete' };
const syl = (w: string) => {
  const s = norm(w);
  const spoken = s.endsWith('%') ? 'treinta por ciento' : SP[s] ?? s;
  return Math.max(1, (spoken.match(/[aeiouáéíóúü]+/g) ?? []).length) + 0.6;
};

// Reparte cada frase en palabras (por sílabas) y en páginas de subtítulos
export const buildWords = (frases: Frase[], claves: string[]) => {
  const keys = new Set(claves.map(norm));
  const words: Word[] = [];
  const pages: Word[][] = [];
  for (const f of frases) {
    const ws = f.texto.split(/\s+/);
    const tot = ws.reduce((a, w) => a + syl(w), 0);
    let c = f.inicio;
    let page: Word[] = [];
    for (const w of ws) {
      const d = (syl(w) / tot) * (f.fin - f.inicio);
      const wd = { text: w, start: c, end: c + d, key: keys.has(norm(w)) };
      c += d;
      words.push(wd);
      const len = page.reduce((a, x) => a + x.text.length + 1, 0);
      if (page.length && (page.length >= 4 || len + w.length > 22 || /[.!?…:]$/.test(page[page.length - 1].text))) {
        pages.push(page);
        page = [];
      }
      page.push(wd);
    }
    if (page.length) pages.push(page);
  }
  return { words, pages };
};

export type Ctx = {
  t: number; // tiempo global (s)
  lt: number; // tiempo dentro de la escena (s)
  start: number;
  end: number;
  g: Guion;
  w: (palabra: string, desde?: number) => number; // momento en que se dice una palabra
  ig: boolean; // versión Instagram: subtítulos y letreros más arriba (lejos de la interfaz de la app)
};

export const Pop: React.FC<{ t: number; at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({
  t,
  at,
  children,
  style,
  from = 0.3,
}) => {
  const s = spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 10, stiffness: 190 } });
  return (
    <div style={{ ...style, opacity: t >= at ? 1 : 0, transform: `${style?.transform ?? ''} scale(${from + (1 - from) * s})` }}>{children}</div>
  );
};

export const Pill: React.FC<{ bg: string; color?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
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

export const Box: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, children, style }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>
);

export const Gancho: React.FC<{ t: number; texto: string; dark?: boolean }> = ({ t, texto, dark }) =>
  t > 3.2 ? null : (
    <Pop t={t} at={0.05} style={{ position: 'absolute', top: 90, left: 60, right: 120, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          background: dark ? '#1a1a1a' : 'white',
          color: dark ? 'white' : '#1a1a1a',
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 48,
          padding: '18px 30px',
          borderRadius: 22,
          textAlign: 'center',
          lineHeight: 1.15,
          opacity: interpolate(t, [2.8, 3.2], [1, 0], clamp),
        }}
      >
        {texto}
      </div>
    </Pop>
  );

export const Burst: React.FC<{ t: number; at: number; text: string; top: number; size?: number; rot?: number }> = ({ t, at, text, top, size = 96, rot = -6 }) =>
  t < at ? null : (
    <Pop t={t} at={at} from={0.2} style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color: YELLOW, WebkitTextStroke: '13px #1a1a1a', paintOrder: 'stroke fill', transform: `rotate(${rot}deg)` }}>
        {text}
      </div>
    </Pop>
  );

export const Snow: React.FC<{ n?: number; speed?: number }> = ({ n = 30, speed = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {Array.from({ length: n }, (_, i) => {
        const x = ((i * 9301 + 49297) % 233280) / 233280;
        const sp = (70 + (i % 7) * 22) * speed;
        const size = 6 + (i % 5) * 4;
        const y = ((frame / FPS) * sp + i * 137) % 2000 - 40;
        return <div key={i} style={{ position: 'absolute', left: `calc(${x * 100}% + ${Math.sin(frame / 18 + i) * 14}px)`, top: y, width: size, height: size, borderRadius: '50%', background: 'white', opacity: 0.85 }} />;
      })}
    </AbsoluteFill>
  );
};

export const Floaters: React.FC<{ t: number; from: number; x: number; y: number; emoji: string; n?: number }> = ({ t, from, x, y, emoji, n = 4 }) =>
  t < from ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const p = ((t - from + i * 0.4) % 1.6) / 1.6;
        return (
          <div key={i} style={{ position: 'absolute', left: x + Math.sin(i * 2 + p * 6) * 60 + i * 50, top: y - p * 300, fontSize: 70, opacity: 1 - p }}>
            {emoji}
          </div>
        );
      })}
    </>
  );

export const Sala: React.FC<{ children?: React.ReactNode; night?: boolean }> = ({ children, night }) => (
  <AbsoluteFill
    style={{
      background: night
        ? 'linear-gradient(180deg,#2a2f5e 0%,#3a3f78 74%,#3a2f55 74%,#2c2546 100%)'
        : 'linear-gradient(180deg,#FFE3C2 0%,#FFD9B0 74%,#E0B48A 74%,#CFA174 100%)',
    }}
  >
    <div style={{ position: 'absolute', left: 90, top: 520, width: 18, height: 760, background: '#5b4636' }} />
    <div style={{ position: 'absolute', left: 10, top: 440, width: 180, height: 140, background: '#FFF1C9', clipPath: 'polygon(20% 0,80% 0,100% 100%,0 100%)' }} />
    <div style={{ position: 'absolute', left: -120, top: 360, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,230,150,0.55), transparent 70%)' }} />
    {children}
  </AbsoluteFill>
);

// Humano con facciones definidas; mood cambia ojos y boca
export const Humano: React.FC<{ mood?: 'feliz' | 'cansado'; hoodie?: string; vest?: boolean }> = ({ mood = 'feliz', hoodie = '#1d1d1f', vest }) => {
  const SKIN = '#D29A78';
  const SKIN_D = '#B97F5E';
  const HAIR = '#231713';
  const INK = '#2a1d17';
  return (
    <svg viewBox="0 0 400 700" width="100%" height="100%">
      <path d="M40 700 Q30 420 200 392 Q370 420 360 700 Z" fill={hoodie} />
      {vest && (
        <g>
          <path d="M70 700 Q66 470 150 420 L170 700 Z" fill="#F5C518" />
          <path d="M330 700 Q334 470 250 420 L230 700 Z" fill="#F5C518" />
          <rect x={74} y={560} width={92} height={18} fill="#dfe3e6" />
          <rect x={234} y={560} width={92} height={18} fill="#dfe3e6" />
        </g>
      )}
      <path d="M168 330 L232 330 L236 404 Q200 420 164 404 Z" fill={SKIN_D} />
      <ellipse cx={92} cy={262} rx={20} ry={30} fill={SKIN} />
      <ellipse cx={308} cy={262} rx={20} ry={30} fill={SKIN} />
      <path d="M96 210 Q96 130 200 126 Q304 130 304 210 L300 290 Q290 350 236 372 Q200 384 164 372 Q110 350 100 290 Z" fill={SKIN} />
      <path d="M112 300 Q122 352 168 370 Q200 382 232 370 Q278 352 288 300 Q270 340 236 350 Q200 360 164 350 Q130 340 112 300 Z" fill="#7a5a48" opacity={0.35} />
      <path d="M90 232 Q80 120 160 96 Q230 76 290 110 Q326 140 310 232 Q300 180 270 160 Q230 176 180 168 Q130 168 108 196 Q96 210 90 232 Z" fill={HAIR} />
      <path d="M128 222 Q152 208 178 218" stroke={HAIR} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M222 218 Q248 208 272 222" stroke={HAIR} strokeWidth={10} fill="none" strokeLinecap="round" />
      {mood === 'cansado' ? (
        <g>
          <path d="M136 256 Q154 266 174 256" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M226 256 Q246 266 266 256" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M140 272 Q154 280 170 272 M230 272 Q246 280 262 272" stroke="#9c6b55" strokeWidth={4} fill="none" />
          <path d="M168 332 Q200 322 232 334" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M300 170 Q312 196 300 206 Q288 196 300 170 Z" fill="#8fd0ff" />
        </g>
      ) : (
        <g>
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
          <path d="M160 322 Q200 362 240 322 Q200 336 160 322 Z" fill="#7a2f2a" />
          <path d="M166 324 Q200 336 234 324 Q228 334 200 336 Q172 334 166 324 Z" fill="#fff" />
          <path d="M156 318 Q200 362 244 318" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      )}
      <path d="M200 258 Q194 290 186 300 Q198 310 214 300" stroke={SKIN_D} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={126} cy={300} rx={18} ry={9} fill="#E8837A" opacity={0.35} />
      <ellipse cx={274} cy={300} rx={18} ry={9} fill="#E8837A" opacity={0.35} />
    </svg>
  );
};

/* ---------- Escenas comunes ---------- */

// El producto con su foto real, etiquetas al ritmo de la voz y Argos enamorado
export const EscenaProducto: React.FC<{ c: Ctx; chipsAt: number[] }> = ({ c, chipsAt }) => {
  const { t, g, lt } = c;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#FFF6D6,#FFE7A3)' }}>
      <Box x={-150} y={860} w={560} h={520} style={{ transform: 'rotate(12deg)' }}>
        <Shiba expr={lt > 1.2 ? 'enamorado' : 'sorprendido'} tail={Math.sin(t * 10) * 18} />
      </Box>
      <div
        style={{
          position: 'absolute',
          left: 220,
          top: 230,
          width: 800,
          height: 980,
          borderRadius: 50,
          background: 'white',
          boxShadow: '0 30px 80px rgba(120,80,0,0.3)',
          overflow: 'hidden',
          transform: `scale(${interpolate(lt, [0, 0.35], [0.85, 1], clamp)})`,
        }}
      >
        <Img src={staticFile(`historias/${g.producto}`)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
      {g.chips.map((ch, i) => (
        <Pop key={ch} t={t} at={chipsAt[i]} style={{ position: 'absolute', left: i % 2 ? 470 : 40, top: 120 + i * 120, transform: `rotate(${i % 2 ? 5 : -5}deg)` }}>
          <Pill bg={i === 0 ? YELLOW : 'white'}>{ch}</Pill>
        </Pop>
      ))}
    </AbsoluteFill>
  );
};

// Oferta: foto pequeña, precio, descuento, calificación/vendidos y envío gratis
export const EscenaPrecio: React.FC<{ c: Ctx; at: { rating?: number; precio: number; envio: number; extra?: number }; extra?: string }> = ({ c, at, extra }) => {
  const { t, g } = c;
  return (
    <Sala>
      <div style={{ position: 'absolute', left: 290, top: 760, width: 500, height: 500, borderRadius: 40, background: 'white', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
        <Img src={staticFile(`historias/${g.producto}`)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
      <Box x={680} y={980} w={420} h={400}>
        <Shiba expr="alegre" tail={Math.sin(t * 14) * 25} />
      </Box>
      {at.rating !== undefined && (
        <Pop t={t} at={at.rating} style={{ position: 'absolute', left: 60, top: 120 }}>
          <Pill bg={YELLOW} size={50}>
            {g.rating ? `★ ${g.rating} · ` : ''}
            {g.vendidos}
          </Pill>
        </Pop>
      )}
      <Pop t={t} at={at.precio} style={{ position: 'absolute', left: 60, top: 270 }}>
        <div style={{ background: 'white', borderRadius: 30, padding: '20px 30px', boxShadow: '0 14px 40px rgba(0,0,0,0.2)', fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 20 }}>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#999', textDecoration: 'line-through' }}>antes {g.antes}</div>
            <div style={{ fontSize: 96, fontWeight: 900, color: '#1a1a1a', lineHeight: 1 }}>{g.precio}</div>
          </div>
          <Pill bg="#e8132b" color="white" size={50} style={{ borderRadius: 18 }}>
            {g.descuento}
          </Pill>
        </div>
      </Pop>
      <Pop t={t} at={at.envio} from={2.2} style={{ position: 'absolute', left: 80, top: 520, transform: 'rotate(-7deg)' }}>
        <div style={{ border: '9px solid #00a650', color: '#00a650', background: 'rgba(255,255,255,0.95)', fontFamily: FONT, fontWeight: 900, fontSize: 60, padding: '8px 26px', borderRadius: 22 }}>
          ENVÍO GRATIS
        </div>
      </Pop>
      {extra && at.extra !== undefined && (
        <Pop t={t} at={at.extra} from={2} style={{ position: 'absolute', left: 120, top: 680, transform: 'rotate(4deg)' }}>
          <Pill bg="#3483FA" color="white" size={42}>
            {extra}
          </Pill>
        </Pop>
      )}
    </Sala>
  );
};

// Cierre: Argos señala, link en la descripción y envío a todo México
export const EscenaCierre: React.FC<{ c: Ctx; envioAt: number; props?: Partial<React.ComponentProps<typeof Shiba>> }> = ({ c, envioAt, props }) => {
  const { t, lt, start, ig } = c;
  const bounce = Math.abs(Math.sin(lt * 5)) * 24;
  const up = ig ? 150 : 0;
  return (
    <Sala>
      <Box x={150} y={200 - up} w={780} h={740}>
        <Shiba pointDown expr={Math.floor(t * 1.2) % 3 === 0 ? 'guino' : 'feliz'} tail={Math.sin(t * 14) * 25} {...props} />
      </Box>
      <Pop t={t} at={start + 0.05} style={{ position: 'absolute', left: 70, right: 70, top: 960 - up, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ background: YELLOW, color: '#1a1a1a', fontFamily: FONT, fontWeight: 900, fontSize: 58, textAlign: 'center', padding: '22px 36px', borderRadius: 30, lineHeight: 1.1, boxShadow: '0 16px 50px rgba(0,0,0,0.25)' }}>
          LINK DE COMPRA
          <br />
          EN LA DESCRIPCIÓN
        </div>
        <svg width="90" height="90" viewBox="0 0 24 24" style={{ marginTop: 4 + bounce }}>
          <path d="M12 3v14m0 0l-6-6m6 6l6-6" stroke="#1a1a1a" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Pop>
      <Pop t={t} at={envioAt} style={{ position: 'absolute', left: 60, right: 120, top: ig ? 1135 : 1580, display: 'flex', justifyContent: 'center' }}>
        <Pill bg="#00a650" color="white" size={40}>
          🚚 Envío a todo México con Mercado Libre
        </Pill>
      </Pop>
    </Sala>
  );
};

/* ---------- Subtítulos y transición ---------- */
const Captions: React.FC<{ t: number; pages: Word[][]; top: number }> = ({ t, pages, top }) => {
  const idx = pages.findIndex((p, i) => t >= p[0].start - 0.05 && t < (pages[i + 1]?.[0].start ?? p[p.length - 1].end + 1.2) - 0.05);
  if (idx < 0) return null;
  return (
    <div style={{ position: 'absolute', top, left: 60, right: 120, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 36, rowGap: 4 }}>
      {pages[idx].map((w, i) => {
        const spoken = t >= w.start;
        const active = spoken && t < w.end + 0.08;
        const pop = spring({ frame: (t - w.start) * FPS + 2, fps: FPS, durationInFrames: 7, config: { damping: 14, stiffness: 260 } });
        return (
          <span
            key={i}
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 80,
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

export type SceneDef = { desde: number; C: React.FC<{ c: Ctx }> }; // desde = índice de bloque donde empieza

export const Historia: React.FC<{ id: string; g: Guion; frases: Frase[]; escenas: SceneDef[]; ig?: boolean }> = ({ id, g, frases, escenas, ig = false }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / FPS;
  const { words, pages } = React.useMemo(() => buildWords(frases, g.claves), [frases, g.claves]);
  const starts = escenas.map((e, i) => (i === 0 ? 0 : frases[e.desde].inicio - 0.08));
  let si = 0;
  starts.forEach((s, i) => {
    if (t >= s) si = i;
  });
  const start = starts[si];
  const end = starts[si + 1] ?? durationInFrames / FPS;
  const w = (p: string, desde = 0) => words.find((x) => norm(x.text) === norm(p) && x.start >= desde)?.start ?? start;
  const c: Ctx = { t, lt: t - start, start, end, g, w, ig };
  const S = escenas[si].C;
  const punch = interpolate(t - start, [0, 0.18, 0.45], [1.06, 1.02, 1], clamp);
  const flash = Math.min(...starts.slice(1).map((s) => Math.abs(t - s)), 9);
  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <S c={c} />
      </AbsoluteFill>
      <Captions t={t} pages={pages} top={ig ? 1250 : 1400} />
      <AbsoluteFill style={{ background: 'white', opacity: interpolate(flash, [0, 0.1], [0.55, 0], clamp) }} />
      <Audio src={staticFile(`historias/${id}/voz.wav`)} />
    </AbsoluteFill>
  );
};
