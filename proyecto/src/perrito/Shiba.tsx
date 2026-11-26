import React from 'react';

// Shiba chibi (propuesta B del usuario) convertido en componente animable.
export type Expr = 'feliz' | 'alegre' | 'frio' | 'sorprendido' | 'enamorado' | 'guino' | 'decidido';

const FUR = '#F0A45D';
const CREAM = '#FFF3E2';
const DARK = '#3A2418';
const OLIVE = '#5F6B3B';
const OLIVE_D = '#4B552D';

type Props = {
  expr?: Expr;
  blink?: boolean; // ojos cerrados un instante
  tail?: number; // grados de giro de la cola
  headTilt?: number; // grados
  hoodie?: boolean; // con la sudadera verde (le queda gigante)
  pointDown?: boolean; // patita señalando hacia abajo
  icicle?: number; // 0..1 tamaño del carámbano en la nariz
  shiverX?: number; // px de temblor
  santaHat?: boolean; // gorro navideño
  sunglasses?: boolean; // lentes de sol
  lights?: number; // 0..1 enredado en luces navideñas (fase de parpadeo)
  cable?: boolean; // enredado en el cable del celular
  blink2?: number; // fase de parpadeo de las luces
};

const Heart: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 8 C-14 -6 -26 6 -16 18 L0 32 L16 18 C26 6 14 -6 0 8 Z"
    fill="#E0475B"
  />
);

const Eyes: React.FC<{ expr: Expr; blink: boolean }> = ({ expr, blink }) => {
  const arc = (cx: number) => (
    <path d={`M${cx - 16} 170 Q${cx} 150 ${cx + 16} 170`} stroke={DARK} strokeWidth={7} fill="none" strokeLinecap="round" />
  );
  const open = (cx: number, r = 17) => (
    <g>
      <circle cx={cx} cy={166} r={r} fill={DARK} />
      <circle cx={cx + 6} cy={159} r={6} fill="#fff" />
      <circle cx={cx - 6} cy={173} r={2.8} fill="#fff" />
    </g>
  );
  if (blink || expr === 'alegre') return <>{arc(158)}{arc(242)}</>;
  if (expr === 'enamorado')
    return (
      <>
        <Heart x={158} y={148} s={1.05} />
        <Heart x={242} y={148} s={1.05} />
      </>
    );
  if (expr === 'guino') return <>{arc(158)}{open(242)}</>;
  if (expr === 'sorprendido') return <>{open(158, 19)}{open(242, 19)}</>;
  return <>{open(158)}{open(242)}</>;
};

const Brows: React.FC<{ expr: Expr }> = ({ expr }) => {
  const s = { stroke: DARK, strokeWidth: 6, strokeLinecap: 'round' as const, fill: 'none' };
  if (expr === 'frio')
    return (
      <>
        <path d="M140 140 L172 128" {...s} />
        <path d="M260 140 L228 128" {...s} />
      </>
    );
  if (expr === 'decidido')
    return (
      <>
        <path d="M140 128 L174 140" {...s} />
        <path d="M260 128 L226 140" {...s} />
      </>
    );
  if (expr === 'sorprendido')
    return (
      <>
        <path d="M144 132 Q158 120 172 132" {...s} />
        <path d="M228 132 Q242 120 256 132" {...s} />
      </>
    );
  return null;
};

const Mouth: React.FC<{ expr: Expr }> = ({ expr }) => {
  if (expr === 'frio')
    // dientes castañeteando
    return (
      <g>
        <rect x={182} y={210} width={36} height={16} rx={5} fill={DARK} />
        <rect x={186} y={212} width={28} height={12} rx={3} fill="#fff" />
        <path d="M193 212 v12 M200 212 v12 M207 212 v12" stroke="#c9c9c9" strokeWidth={2} />
      </g>
    );
  if (expr === 'sorprendido')
    return (
      <g>
        <path d="M200 206 v6" stroke={DARK} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={200} cy={224} rx={10} ry={13} fill={DARK} />
        <ellipse cx={200} cy={230} rx={6} ry={4} fill="#F07C82" />
      </g>
    );
  if (expr === 'decidido')
    return <path d="M184 216 Q200 226 216 216" stroke={DARK} strokeWidth={5} fill="none" strokeLinecap="round" />;
  return (
    <g>
      <path d="M200 206 v6" stroke={DARK} strokeWidth={3} strokeLinecap="round" />
      <path d="M178 212 Q200 240 222 212 Z" fill={DARK} />
      <ellipse cx={200} cy={225} rx={9} ry={6} fill="#F07C82" />
    </g>
  );
};

export const Shiba: React.FC<Props> = ({
  expr = 'feliz',
  blink = false,
  tail = 0,
  headTilt = 0,
  hoodie = false,
  pointDown = false,
  icicle = 0,
  shiverX = 0,
  santaHat = false,
  sunglasses = false,
  lights = 0,
  cable = false,
  blink2 = 0,
}) => {
  return (
    <svg viewBox="-40 -20 480 420" width="100%" height="100%" style={{ overflow: 'visible' }}>
      <g transform={`translate(${shiverX} 0)`}>
        <ellipse cx={200} cy={372} rx={hoodie ? 150 : 115} ry={12} fill="#000" opacity={0.15} />
        {/* cola */}
        <g transform={`rotate(${tail} 262 330)`}>
          <circle cx={292} cy={292} r={36} fill="#D9843F" />
          <circle cx={296} cy={288} r={16} fill={CREAM} />
        </g>

        {hoodie ? (
          // sudadera gigante: cuerpo, mangas que le cuelgan, bolsa canguro y cordones
          <g>
            <path d="M70 372 Q60 245 200 228 Q340 245 330 372 Z" fill={OLIVE} />
            <path d="M80 268 Q30 300 46 372 L104 372 Q96 320 120 290 Z" fill={OLIVE_D} />
            <path d="M320 268 Q370 300 354 372 L296 372 Q304 320 280 290 Z" fill={OLIVE_D} />
            <path d="M140 318 L260 318 L276 366 L124 366 Z" fill={OLIVE_D} />
            <path d="M184 262 L178 318 M216 262 L222 318" stroke="#e9e3d2" strokeWidth={4} strokeLinecap="round" />
            <circle cx={178} cy={320} r={4} fill="#c8c8c8" />
            <circle cx={222} cy={320} r={4} fill="#c8c8c8" />
          </g>
        ) : (
          <>
            <g>
              <path d="M128 365 Q118 250 200 238 Q282 250 272 365 Z" fill={FUR} />
              <path d="M165 365 Q160 282 200 272 Q240 282 235 365 Z" fill={CREAM} />
            </g>
            <g>
              <rect x={158} y={312} width={32} height={54} rx={16} fill={FUR} />
              {pointDown ? null : <rect x={210} y={312} width={32} height={54} rx={16} fill={FUR} />}
              <ellipse cx={174} cy={363} rx={19} ry={9} fill={CREAM} />
              {pointDown ? null : <ellipse cx={226} cy={363} rx={19} ry={9} fill={CREAM} />}
            </g>
          </>
        )}

        {/* cabeza */}
        <g transform={`rotate(${headTilt} 200 250)`}>
          {hoodie ? (
            // capucha alrededor de la cara (las orejas quedan como bultitos)
            <g>
              <path d="M200 30 C80 30 70 140 78 220 Q90 280 200 282 Q310 280 322 220 C330 140 320 30 200 30 Z" fill={OLIVE} />
              <path d="M122 70 L118 24 L168 52 Z" fill={OLIVE} stroke={OLIVE} strokeWidth={18} strokeLinejoin="round" />
              <path d="M278 70 L282 24 L232 52 Z" fill={OLIVE} stroke={OLIVE} strokeWidth={18} strokeLinejoin="round" />
            </g>
          ) : (
            <>
              <g>
                <path d="M122 112 L120 36 L180 74 Z" fill={FUR} stroke={FUR} strokeWidth={16} strokeLinejoin="round" />
                <path d="M134 98 L133 58 L165 80 Z" fill="#FFD6B8" stroke="#FFD6B8" strokeWidth={8} strokeLinejoin="round" />
              </g>
              <g>
                <path d="M278 112 L280 36 L220 74 Z" fill={FUR} stroke={FUR} strokeWidth={16} strokeLinejoin="round" />
                <path d="M266 98 L267 58 L235 80 Z" fill="#FFD6B8" stroke="#FFD6B8" strokeWidth={8} strokeLinejoin="round" />
              </g>
            </>
          )}
          <circle cx={200} cy={160} r={98} fill={FUR} />
          <path
            d="M200 148 C168 148 112 175 118 216 C124 252 170 258 200 258 C230 258 276 252 282 216 C288 175 232 148 200 148 Z"
            fill={CREAM}
          />
          <circle cx={158} cy={118} r={9} fill={CREAM} />
          <circle cx={242} cy={118} r={9} fill={CREAM} />
          <Brows expr={expr} />
          <Eyes expr={expr} blink={blink} />
          <ellipse cx={200} cy={197} rx={13} ry={9} fill={DARK} />
          <Mouth expr={expr} />
          <ellipse cx={128} cy={212} rx={15} ry={9} fill={expr === 'frio' ? '#9cc7ff' : '#F7948E'} opacity={0.6} />
          <ellipse cx={272} cy={212} rx={15} ry={9} fill={expr === 'frio' ? '#9cc7ff' : '#F7948E'} opacity={0.6} />
          {icicle > 0 && (
            <path
              d={`M190 203 L210 203 L200 ${203 + 34 * icicle} Z`}
              fill="#CDEBFF"
              stroke="#9fd2f5"
              strokeWidth={2}
              opacity={0.95}
            />
          )}
          {hoodie && (
            // borde de la capucha sobre la frente
            <path d="M92 150 Q110 50 200 46 Q290 50 308 150 Q290 84 200 82 Q110 84 92 150 Z" fill={OLIVE_D} />
          )}
          {sunglasses && (
            <g>
              <rect x={124} y={146} width={64} height={42} rx={14} fill="#1b1b1f" />
              <rect x={212} y={146} width={64} height={42} rx={14} fill="#1b1b1f" />
              <path d="M188 160 Q200 152 212 160" stroke="#1b1b1f" strokeWidth={7} fill="none" />
              <path d="M134 154 L156 154" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
              <path d="M222 154 L244 154" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
            </g>
          )}
          {santaHat && (
            <g>
              <path d="M110 92 Q170 -30 300 20 Q250 40 290 96 Z" fill="#D6453D" />
              <circle cx={306} cy={24} r={22} fill="#fff" />
              <rect x={96} y={78} width={212} height={34} rx={17} fill="#fff" />
            </g>
          )}
        </g>

        {!hoodie && (
          <g>
            <path d="M142 246 Q200 274 258 246 L256 260 Q200 288 144 260 Z" fill="#D6453D" />
            <circle cx={200} cy={281} r={10} fill="#F5C542" />
          </g>
        )}

        {lights > 0 && (
          <g>
            <path d="M120 300 Q200 250 280 300 M118 340 Q200 300 282 340 M150 250 Q240 210 300 260" stroke="#2f6b2f" strokeWidth={5} fill="none" />
            {[[130, 296], [160, 282], [200, 276], [240, 282], [272, 296], [128, 336], [170, 322], [210, 318], [250, 324], [282, 338], [160, 244], [200, 232], [240, 230], [282, 246]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={9} fill={['#FFD400', '#E0475B', '#4FB3F0', '#7BD66B'][i % 4]} opacity={(Math.floor(blink2 * 4) + i) % 2 === 0 ? 1 : 0.35} />
            ))}
          </g>
        )}
        {cable && (
          <g fill="none" stroke="#f2f2f2" strokeWidth={7} strokeLinecap="round">
            <path d="M100 320 Q200 260 300 320 Q200 380 110 300 Q200 230 296 290" />
            <path d="M130 120 Q200 60 270 130 Q300 230 200 260 Q100 230 130 120" />
            <path d="M296 290 Q340 330 330 380" />
            <rect x={318} y={372} width={26} height={40} rx={6} fill="#cfcfcf" stroke="none" />
          </g>
        )}
        {pointDown && (
          // patita levantada señalando hacia abajo
          <g transform="translate(286 236) rotate(-28)">
            <rect x={0} y={0} width={46} height={120} rx={23} fill={hoodie ? OLIVE_D : FUR} />
            <ellipse cx={23} cy={122} rx={22} ry={16} fill={FUR} />
            <ellipse cx={23} cy={126} rx={15} ry={9} fill={CREAM} />
          </g>
        )}
      </g>
    </svg>
  );
};
