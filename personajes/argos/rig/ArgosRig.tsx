import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

// Prueba de animación por recortes (cutout) de Argos: piezas sacadas de su propio dibujo, animadas cuadro por cuadro
export const RIG_FPS = 30;
export const RIG_FRAMES = 3 * RIG_FPS;
const W = 432, H = 618; // tamaño del dibujo original; todas las piezas comparten estas coordenadas
const ESC = 2.3;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.inOut(Easing.sin);
// valor por fotogramas clave [tiempo, valor]
const k = (t: number, pts: [number, number][], e = ease) => interpolate(t, pts.map((p) => p[0]), pts.map((p) => p[1]), { ...clamp, easing: e });
// resorte amortiguado: reacción a un golpe en el tiempo t0
const resorte = (t: number, t0: number, amp: number, f = 9, amort = 5) => (t < t0 ? 0 : amp * Math.exp(-amort * (t - t0)) * Math.sin(f * (t - t0)));

const Pieza: React.FC<{ n: string; ox: number; oy: number; rot?: number; sx?: number; sy?: number; dx?: number; dy?: number; children?: React.ReactNode }> = ({ n, ox, oy, rot = 0, sx = 1, sy = 1, dx = 0, dy = 0, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: `${ox}px ${oy}px`, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${sx}, ${sy})` }}>
    {n && <Img src={staticFile(`argos-rig/${n}.png`)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} />}
    {children}
  </div>
);

// párpados: tapan el ojo con el color del pelo y dibujan la línea del ojo cerrado (feliz = curva hacia arriba)
const Parpados: React.FC<{ c: number; feliz?: boolean }> = ({ c, feliz }) =>
  c <= 0.02 ? null : (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      {[[148, 204], [293, 203]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 32} y={y - 34} width={64} height={68 * c} rx={20} fill="#FAA521" />
          {c > 0.85 && (feliz ? <path d={`M${x - 22} ${y + 4} Q${x} ${y - 18} ${x + 22} ${y + 4}`} stroke="#3a1a12" strokeWidth={9} fill="none" strokeLinecap="round" /> : <path d={`M${x - 22} ${y - 2} Q${x} ${y + 14} ${x + 22} ${y - 2}`} stroke="#3a1a12" strokeWidth={9} fill="none" strokeLinecap="round" />)}
        </g>
      ))}
    </svg>
  );

export const ArgosRig: React.FC = () => {
  const t = useCurrentFrame() / RIG_FPS;
  // 0–0.35 se agacha (anticipación) · 0.35–0.75 brinca · 0.75 aterriza · 1.1–2.0 ladea la cabeza curioso · 2.0–2.6 feliz al otro lado · 2.6–3 vuelve
  const salto = k(t, [[0.35, 0], [0.55, -170], [0.75, 0]], Easing.out(Easing.quad)) * (t < 0.55 ? 1 : 1);
  const caida = t >= 0.55 && t <= 0.75 ? k(t, [[0.55, -170], [0.75, 0]], Easing.in(Easing.quad)) : null;
  const y = caida ?? salto;
  const sy = k(t, [[0, 1], [0.3, 0.88], [0.4, 1.1], [0.55, 1.04], [0.75, 1], [0.8, 0.86], [0.95, 1.04], [1.05, 1]]);
  const sx = 1 / Math.sqrt(sy);
  const respira = 1 + Math.sin(t * 4) * 0.012;
  const ladeo = k(t, [[0, 0], [0.3, 3], [0.5, -2], [0.85, 0], [1.1, 0], [1.4, 11], [1.9, 10], [2.15, -9], [2.55, -8], [2.85, 0]]);
  const cabezaY = k(t, [[0, 0], [0.3, 10], [0.45, -10], [0.8, 14], [0.95, 0]]);
  // orejas: se van hacia atrás por la inercia del brinco y rebotan; un movimiento rápido al ladear
  const orejaI = k(t, [[0.35, 0], [0.5, 8], [0.7, -4]]) + resorte(t, 0.78, -9) + resorte(t, 1.45, 7, 22, 6) + resorte(t, 2.2, -6, 20, 6);
  const orejaD = k(t, [[0.35, 0], [0.5, -8], [0.7, 4]]) + resorte(t, 0.78, 9) + resorte(t, 1.6, -8, 22, 6) + resorte(t, 2.2, 6, 20, 6);
  // cola: menea rápido de felicidad
  const cola = Math.sin(t * 22) * (t < 0.75 ? 5 : 10) + k(t, [[0.35, 0], [0.55, 10], [0.75, 0]]);
  // dije: péndulo que reacciona al brinco y al ladeo
  const dije = resorte(t, 0.35, 14, 11, 3) + resorte(t, 0.78, -18, 11, 3) + resorte(t, 1.4, -10, 11, 3) + resorte(t, 2.15, 12, 11, 3);
  // parpadeos: normal a 1.55 s, ojos felices 2.2–2.5 s
  const parp = Math.max(k(t, [[1.5, 0], [1.56, 1], [1.62, 1], [1.7, 0]], Easing.linear), k(t, [[2.15, 0], [2.22, 1], [2.5, 1], [2.58, 0]], Easing.linear));
  const feliz = t > 2.1 && t < 2.6;
  const sombra = 1 + y / 400;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#FFF7EE 0%,#FFEBD6 74%,#F8D9B6 74%,#F1CC9F 100%)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 540 - 230 * sombra, top: 1478, width: 460 * sombra, height: 46, borderRadius: '50%', background: 'rgba(90,50,20,0.16)' }} />
      <div style={{ position: 'absolute', left: 540 - (W * ESC) / 2, top: 1500 - H * ESC, width: W, height: H, transform: `scale(${ESC})`, transformOrigin: '0 0' }}>
        {/* todo el cuerpo se aplasta y estira desde las patas */}
        <Pieza n="" ox={216} oy={612} dy={y / ESC} sx={sx} sy={sy * respira}>
          <Pieza n="cola" ox={66} oy={560} rot={cola} />
          <Pieza n="cuerpo" ox={216} oy={612} />
          <Pieza n="" ox={216} oy={360} rot={ladeo} dy={cabezaY / ESC}>
            <Pieza n="oreja_i" ox={120} oy={100} rot={orejaI} />
            <Pieza n="oreja_d" ox={315} oy={100} rot={orejaD} />
            <Pieza n="cabeza" ox={216} oy={360}>
              <Parpados c={parp} feliz={feliz} />
            </Pieza>
          </Pieza>
          <Pieza n="collar" ox={216} oy={360} rot={ladeo * 0.25} />
          <Pieza n="dije" ox={230} oy={368} rot={dije + ladeo * 0.3} />
        </Pieza>
      </div>
    </AbsoluteFill>
  );
};
