import React from 'react';
import '@fontsource/montserrat/900.css';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Spr } from './Modelos';
import { Sala } from '../gatitos/Gatitos';
import { Parque } from './Ciudad';

// "El osito": Argos le regala un peluche a Laika y ella lo lleva a todos lados, hasta para dormir.
// Personajes = dibujos oficiales de sus hojas; cada situación usa la pose adecuada y el osito se acomoda a esa pose.
export const OSO_FPS = 60;
export const OSO_DUR = 21.5;
const LINE = '#3a1f14';
const PISO = 1600;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const io = Easing.inOut(Easing.cubic);
const k = (t: number, ts: number[], vs: number[], e = io) => interpolate(t, ts, vs, { ...clamp, easing: e });
const pop = (t: number, t0: number, d = 0.3) => interpolate(t, [t0, t0 + d * 0.6, t0 + d], [0, 1.1, 1], clamp);
const aplasta = (lt: number) => { const sy = interpolate(lt, [0, 0.1, 0.22, 0.34], [0.86, 1.07, 0.97, 1], clamp); return { sy, sx: 1 / Math.sqrt(sy) }; };
const T = { s2: 4.4, s3: 7.6, s4: 10.2, s5: 12.8, s6: 15.6 };

// el osito: se dibuja con su base en (x, y)
const Oso: React.FC<{ x: number; y: number; h: number; rot?: number; flip?: boolean; origen?: string; sx?: number; sy?: number }> = ({ x, y, h, rot = 0, flip, origen = '50% 100%', sx = 1, sy = 1 }) => (
  <div style={{ position: 'absolute', left: x - (h * 600 / 680) / 2, top: y - h, height: h, width: h * 600 / 680, transform: `scale(${flip ? -sx : sx}, ${sy}) rotate(${rot}deg)`, transformOrigin: origen }}>
    <Img src={staticFile('oso/oso.png')} style={{ width: '100%', height: '100%' }} />
  </div>
);
const Emoji: React.FC<{ e: string; x: number; y: number; s?: number; op?: number; size?: number; rot?: number }> = ({ e, x, y, s = 1, op = 1, size = 90, rot = 0 }) => (
  <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, fontSize: size, lineHeight: 1, opacity: op, transform: `scale(${s}) rotate(${rot}deg)` }}>{e}</div>
);
const Corazones: React.FC<{ t: number; t0: number; x: number; y: number; n?: number; r?: number; t1?: number }> = ({ t, t0, x, y, n = 8, r = 300, t1 = 99 }) => (
  <>
    {t > t0 && t < t1 && Array.from({ length: n }, (_, i) => {
      const p = ((t - t0) * 0.55 + i / n) % 1; const a = -Math.PI / 2 + (i / n - 0.5) * 2.2;
      return <Emoji key={i} e={['💗', '💖', '💕', '❤️'][i % 4]} x={x + Math.cos(a) * p * r} y={y + Math.sin(a) * p * r - p * 120} size={50 + (i % 3) * 16} op={(1 - p) * Math.min(1, (t - t0) * 3)} />;
    })}
  </>
);
const Sombra: React.FC<{ x: number; w: number; y?: number }> = ({ x, w, y = PISO }) => <div style={{ position: 'absolute', left: x - w / 2, top: y - 20, width: w, height: 40, borderRadius: '50%', background: 'rgba(90,50,30,0.17)' }} />;
const Camara: React.FC<{ x: number; y: number; z: number; piso?: string; children: React.ReactNode }> = ({ x, y, z, piso = '#dcc0ab', children }) => (
  <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${540 - x * z}px, ${960 - y * z}px) scale(${z})` }}>
    <div style={{ position: 'absolute', left: -600, right: -600, top: 1700, height: 1400, background: piso }} />
    {children}
  </div>
);

/* ---------------- escenarios ---------------- */
const Cocina: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: 'repeating-linear-gradient(90deg,#fff5e8 0 90px,#ffeedd 90px 180px)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 560, height: 260, background: 'repeating-linear-gradient(90deg,#bfe3e0 0 60px,#fff 60px 64px), repeating-linear-gradient(0deg,#bfe3e0 0 60px,#fff 60px 64px)', backgroundBlendMode: 'multiply', borderTop: `6px solid ${LINE}`, borderBottom: `6px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 0, right: 300, top: 820, height: 480, background: '#e9b07a', border: `8px solid ${LINE}` }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: 40 + i * 260, top: 60, width: 210, height: 340, border: `6px solid ${LINE}`, borderRadius: 14, background: '#f2c391' }}><div style={{ position: 'absolute', right: 20, top: 150, width: 16, height: 50, borderRadius: 8, background: LINE }} /></div>)}
    </div>
    <div style={{ position: 'absolute', left: -10, right: 290, top: 790, height: 44, background: '#fff', border: `8px solid ${LINE}`, borderRadius: 10 }} />
    <div style={{ position: 'absolute', right: 30, top: 380, width: 260, height: 920, background: '#dfe9f2', border: `8px solid ${LINE}`, borderRadius: 24 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 300, height: 8, background: LINE }} />
      <div style={{ position: 'absolute', left: 26, top: 100, width: 16, height: 90, borderRadius: 8, background: LINE }} /><div style={{ position: 'absolute', left: 26, top: 380, width: 16, height: 120, borderRadius: 8, background: LINE }} />
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1300, bottom: 0, background: 'repeating-linear-gradient(90deg,#f3d9b8 0 140px,#e9c9a2 140px 280px)', borderTop: `8px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 120, top: 380, width: 200, height: 160, borderRadius: 16, background: '#fff', border: `7px solid ${LINE}` }}><div style={{ position: 'absolute', inset: 14, background: 'linear-gradient(#9fd8ff,#e8f7ff)', borderRadius: 8 }} /></div>
  </>
);
const Recamara: React.FC<{ t: number; luz: number }> = ({ t, luz }) => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#2c2550 0%,#3d3468 62%,#2a2240 62%,#241d36 100%)' }} />
    <div style={{ position: 'absolute', left: 640, top: 300, width: 320, height: 420, background: 'linear-gradient(180deg,#0c1533,#1d2e63)', border: '16px solid #e9e2f0', outline: `6px solid ${LINE}`, borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: 40, top: 46, width: 80, height: 80, borderRadius: '50%', background: '#fdf3c8', boxShadow: '0 0 60px 20px rgba(253,243,200,0.5)' }} />
      {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ position: 'absolute', left: (i * 61) % 280, top: (i * 97) % 380, width: 6, height: 6, borderRadius: 3, background: '#fff', opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)) }} />)}
    </div>
    <div style={{ position: 'absolute', left: 80, top: 520, width: 200, height: 420, background: 'radial-gradient(circle at 50% 18%, rgba(255,210,140,0.75), transparent 60%)', opacity: luz }} />
    <div style={{ position: 'absolute', left: 140, top: 620, width: 80, height: 70, background: '#ffd98a', borderRadius: '40px 40px 8px 8px', border: `6px solid ${LINE}`, opacity: 0.4 + 0.6 * luz }} />
    {/* cama */}
    <div style={{ position: 'absolute', left: 60, top: 900, width: 960, height: 460, background: '#8a5a3c', borderRadius: '50px 50px 0 0', border: `9px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 140, top: 1080, width: 400, height: 170, background: '#f3f3f8', borderRadius: 60, border: `7px solid ${LINE}` }} />
    <div style={{ position: 'absolute', left: 30, top: 1330, width: 1020, height: 320, background: 'linear-gradient(180deg,#e8a7c8,#d98bb5)', borderRadius: 40, border: `9px solid ${LINE}` }}>
      {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 60 + i * 160, top: 40 + (i % 2) * 90, fontSize: 60, opacity: 0.5 }}>⭐</div>)}
    </div>
  </>
);

/* ---------------- composición ---------------- */
export const OsoPeluche: React.FC = () => {
  const t = useCurrentFrame() / OSO_FPS;
  const resp = 1 + Math.sin(t * 3) * 0.012;
  let escena: React.ReactNode = null;

  if (t < T.s2) {
    /* 1. Sala: Laika aburrida; Argos llega escondiendo algo y saca el osito */
    const ax = k(t, [0.6, 2.2], [1350, 760], Easing.out(Easing.quad));
    const camina = t > 0.6 && t < 2.2;
    const saca = t > 2.6;
    const cz = k(t, [0, 2.4, 3.2], [1.0, 1.0, 1.25]);
    escena = (
      <Camara x={k(t, [2.4, 3.2], [540, 600])} y={k(t, [2.4, 3.2], [1080, 1180])} z={cz}>
        <Sala t={t} />
        <Sombra x={300} w={330} /><Sombra x={ax} w={300} />
        <Spr src={t < 2.3 ? 'laika-perfil/triste' : 'laika-perfil/sentada'} x={300} y={PISO} h={470} sy={resp} rot={t < 2.3 ? Math.sin(t) * 2 : 0} />
        {t < 2.3 && <Emoji e="💭" x={420} y={1010} size={70} op={0.8} />}
        {camina ? (
          <Spr src={Math.floor(t * 7) % 2 ? 'argos-perfil/correr1' : 'argos-perfil/correr2'} x={ax} y={PISO - Math.abs(Math.sin(t * 9)) * 18} h={330} />
        ) : (
          <>
            <Spr src={saca ? 'argos-hoja/feliz' : 'argos-hoja/de-pie'} x={ax} y={PISO} h={saca ? 520 : 600} sy={saca ? aplasta(t - 2.6).sy : resp} />
            {saca && <Oso x={ax - 150} y={PISO - 160} h={300 * pop(t, 2.6, 0.35)} rot={-8 + Math.sin(t * 5) * 3} />}
            {!saca && t > 2.2 && <Emoji e="🎵" x={ax + 160} y={1080 - ((t * 1.5) % 1) * 60} size={60} />}
          </>
        )}
        {saca && Array.from({ length: 6 }, (_, i) => <Emoji key={i} e="✨" x={ax - 150 + Math.cos(i + t * 2) * 190} y={PISO - 330 + Math.sin(i * 2 + t * 2) * 150} size={46} op={Math.abs(Math.sin(t * 4 + i))} />)}
      </Camara>
    );
  } else if (t < T.s3) {
    /* 2. Reacción: close-up de Laika sorprendida → feliz → lo abraza; Argos enamorado */
    const lt = t - T.s2;
    const abraza = lt > 1.3;
    escena = (
      <>
        <AbsoluteFill style={{ background: '#dcc0ab' }} />
        <Sala t={t} />
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, rgba(255,190,215,0.55), rgba(255,235,240,0.2) 70%)' }} />
        {lt < 0.7 ? (
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${k(lt, [0, 0.7], [1.0, 1.08])})`, transformOrigin: '540px 1100px' }}>
            <Spr src="modelos/laika/asustada" x={540} y={1500} h={760} sy={aplasta(lt).sy} />
            <Emoji e="❗" x={800} y={700} s={pop(lt, 0.05)} size={130} />
          </div>
        ) : !abraza ? (
          <>
            <Spr src="laika-perfil/celebra" x={540} y={1640} h={900} sy={aplasta(lt - 0.7).sy} rot={Math.sin(t * 9) * 3} />
            <Corazones t={t} t0={T.s2 + 0.75} x={540} y={900} r={380} />
          </>
        ) : (
          <>
            {/* abrazo: pose con las patitas juntas al pecho; el osito queda entre sus patitas */}
            <Spr src="laika-perfil/pensando" x={420} y={1640} h={880} sy={resp} rot={-4 + Math.sin(t * 2.5) * 3} />
            <Oso x={428} y={1560} h={440} rot={4 + Math.sin(t * 2.5) * 3} />
            <Spr src="laika-perfil/pensando" x={420} y={1640} h={880} sy={resp} rot={-4 + Math.sin(t * 2.5) * 3} recorte="inset(47% 16% 37% 16%)" />
            <Spr src="argos-perfil/enamorado" x={880} y={1640} h={560} rot={Math.sin(t * 4) * 3} sy={resp} />
            <Corazones t={t} t0={T.s2 + 1.35} x={480} y={1000} r={320} />
          </>
        )}
      </>
    );
  } else if (t < T.s4) {
    /* 3. Cocina: comen juntos, el osito con su platito */
    const lt = t - T.s3;
    const come = Math.max(0, Math.sin(lt * 6));
    escena = (
      <Camara x={540} y={k(lt, [0, 2.6], [1150, 1180])} z={k(lt, [0, 2.6], [1.08, 1.15])} piso="#e9c9a2">
        <Cocina />
        <Sombra x={430} w={330} y={1560} /><Sombra x={720} w={200} y={1560} />
        <Spr src="laika-perfil/sentada" x={430} y={1560} h={470} sy={1 - come * 0.04} rot={come * 5} />
        <Oso x={720} y={1560} h={260} rot={Math.sin(lt * 2) * 3} />
        {[[430, 1585, 190, '#ff8fb3'], [720, 1590, 120, '#9fd0ff']].map(([x, y, w, c], i) => (
          <div key={i} style={{ position: 'absolute', left: (x as number) - (w as number) / 2, top: (y as number) - 40, width: w as number, height: 60, background: c as string, border: `6px solid ${LINE}`, borderRadius: '10px 10px 50px 50px' }}>
            <div style={{ position: 'absolute', left: 12, right: 12, top: -14, height: 22, borderRadius: '50%', background: '#c98a54', border: `4px solid ${LINE}` }} />
          </div>
        ))}
        {lt > 0.3 && [0, 1, 2].map((i) => { const p = ((lt * 1.3 + i * 0.33) % 1); return <Emoji key={i} e="✨" x={430 + (i - 1) * 80} y={1500 - p * 120} size={36} op={1 - p} />; })}
        <Emoji e="😋" x={590} y={1180} s={pop(t, T.s3 + 0.6)} size={80} />
      </Camara>
    );
  } else if (t < T.s5) {
    /* 4. Parque: pasea llevándolo de la orejita */
    const lt = t - T.s4;
    const lx = k(lt, [0, 2.6], [250, 700], Easing.linear);
    const bob = Math.abs(Math.sin(lt * 8)) * 16;
    escena = (
      <>
        <AbsoluteFill style={{ background: '#7cc66e' }} />
        <Parque off={lt * 160} t={t} />
        <Sombra x={lx} w={300} y={PISO + 60} />
        <Spr src="laika-perfil/camina" x={lx} y={PISO + 60 - bob} h={430} flip rot={Math.sin(lt * 16) * 2} />
        {/* osito colgando de su boca, se columpia al caminar */}
        <Oso x={lx + 150} y={PISO - 80 - bob} h={190} rot={Math.sin(lt * 8) * 12} origen="50% 5%" />
        {[0, 1].map((i) => <Emoji key={i} e="🦋" x={lx + 120 + Math.sin(lt * 3 + i * 3) * 160} y={1050 + Math.cos(lt * 4 + i) * 60} size={56} />)}
      </>
    );
  } else if (t < T.s6) {
    /* 5. Sillón: el osito en medio… Argos celoso */
    const lt = t - T.s5;
    const celoso = lt > 1.3;
    escena = (
      <Camara x={540} y={1180} z={k(lt, [0, 2.8], [1.05, 1.18])}>
        <Sala t={t} />
        <AbsoluteFill style={{ background: `rgba(120,170,255,${0.08 + 0.05 * Math.sin(t * 20)})` }} />
        <Spr src="laika-perfil/sentada" x={340} y={1500} h={440} sy={resp} rot={Math.sin(t * 2) * 2} />
        <Oso x={540} y={1490} h={250} rot={4} />
        <Spr src={celoso ? 'argos-hoja/enojado' : 'argos-perfil/sentado'} x={770} y={1500} h={celoso ? 400 : 380} sy={celoso ? aplasta(lt - 1.3).sy : resp} />
        {celoso && <Emoji e="💢" x={880} y={1080} s={1 + Math.abs(Math.sin(t * 8)) * 0.15} size={90} />}
        {celoso && <Emoji e="👀" x={640} y={1150} s={pop(t, T.s5 + 1.5)} size={70} />}
      </Camara>
    );
  } else {
    /* 6. Noche: duerme abrazada a su osito; Argos los mira y se acurruca con ellos */
    const lt = t - T.s6;
    const llega = lt > 2.0, acuesta = lt > 3.6;
    const resp2 = 1 + Math.sin(t * 1.8) * 0.03;
    escena = (
      <Camara piso="#241d36" x={k(lt, [0, 5.9], [560, 520])} y={k(lt, [0, 5.9], [1180, 1240])} z={k(lt, [0, 5.9], [1.1, 1.3])}>
        <Recamara t={t} luz={k(lt, [0, 1.2], [1, 0.25])} />
        <Spr src="laika-perfil/acurrucada" x={420} y={1330} h={300} sy={resp2} />
        {/* osito acostado entre sus patitas, la cobija lo tapa a la mitad */}
        <Oso x={540} y={1330} h={210} rot={78} origen="50% 50%" sy={resp2} />
        {acuesta && <Spr src="argos-perfil/dormir" x={760} y={1340} h={240} flip sy={resp2} />}
        {llega && !acuesta && <Spr src={lt < 2.9 ? 'argos-hoja/feliz' : 'argos-perfil/enamorado'} x={880} y={1300} h={lt < 2.9 ? 430 : 380} sy={aplasta(lt - 2.0).sy} />}
        <div style={{ position: 'absolute', left: 30, top: 1300, width: 1020, height: 340, background: 'linear-gradient(180deg,#e8a7c8,#d98bb5)', borderRadius: '60px 60px 40px 40px', border: `9px solid ${LINE}` }} />
        {[0, 1, 2].map((i) => { const p = ((lt * 0.55 + i * 0.33) % 1); return <Emoji key={i} e="💤" x={470 + p * 90} y={1130 - p * 220} size={44 + i * 12} op={1 - p} />; })}
        <Corazones t={t} t0={T.s6 + 4.0} x={600} y={1150} n={7} r={260} />
      </Camara>
    );
  }
  const flash = Math.max(0, ...[T.s2, T.s3, T.s4, T.s5, T.s6].map((m) => interpolate(t, [m - 0.01, m, m + 0.15], [0, 0.45, 0], clamp)));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#111' }}>
      {escena}
      {t > T.s6 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 55%, transparent 55%, rgba(0,0,20,0.4) 100%)' }} />}
      <AbsoluteFill style={{ background: '#fff', opacity: t > 0.05 ? flash : 0 }} />
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(255,255,255,0.95)', color: '#1a1a1a', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 54, padding: '22px 34px', borderRadius: 26, textAlign: 'center', lineHeight: 1.2, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
          Le regalé un osito… y ahora lo lleva a todos lados 🧸💕
        </div>
      </div>
      <Audio src={staticFile('oso/audio.wav')} />
    </AbsoluteFill>
  );
};
