import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile } from 'remotion';
import { Shiba } from '../perrito/Shiba';
import {
  Box, Burst, clamp, Ctx, EscenaCierre, EscenaPrecio, EscenaProducto, Floaters, FONT, Frase, Gancho, Guion, Historia, Humano, Pill, Pop, Sala, SceneDef, Snow, YELLOW,
} from './engine';
import G from '../../historias/guiones.json';
import fCobertor from '../../public/historias/cobertor/frases.json';
import fArbol from '../../public/historias/arbol/frases.json';
import fBotas from '../../public/historias/botas/frases.json';
import fOttocast from '../../public/historias/ottocast/frases.json';

const GU = G as unknown as Record<string, Guion>;
export const durationOf = (f: Frase[]) => Math.round((f[f.length - 1].fin + 1.3) * 30);

/* ====================== COBERTOR ====================== */
const Recamara: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg,#26305e 0%,#34417a 70%,#2c2752 70%,#231f44 100%)' }}>
    <div style={{ position: 'absolute', left: 620, top: 230, width: 340, height: 420, background: 'linear-gradient(180deg,#0c1533,#1d2e63)', border: '16px solid #e9eef8', borderRadius: 14, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: 34, top: 34, width: 64, height: 64, borderRadius: '50%', background: '#fdf3c8' }} />
    </div>
    {children}
  </AbsoluteFill>
);

const CobijaPesada: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt, g } = c;
  const wiggle = Math.sin(t * 9) * 10;
  return (
    <Recamara>
      {/* cama */}
      <div style={{ position: 'absolute', left: 80, top: 1080, width: 920, height: 260, borderRadius: 30, background: '#8a5a3c' }} />
      <Box x={130} y={600} w={760} h={700}>
        <Shiba expr={lt > 1.6 ? 'decidido' : 'sorprendido'} headTilt={wiggle * 0.6} tail={wiggle * 2} />
      </Box>
      {/* cobija gruesa y café de la abuela */}
      <div style={{ position: 'absolute', left: 60, top: 1010 + Math.sin(t * 9) * 8, width: 960, height: 360, borderRadius: '60px 60px 30px 30px', background: 'repeating-linear-gradient(45deg,#7b4a2f 0 40px,#6a3f27 40px 80px)', boxShadow: 'inset 0 20px 0 rgba(255,255,255,0.08)' }} />
      <Burst t={t} at={c.start + 1.4} text="¡UGH!" top={420} size={110} />
      <Gancho t={t} texto={g.gancho} />
    </Recamara>
  );
};

const Rescate: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  const press = interpolate(lt, [0, 0.4], [0, 1], clamp);
  return (
    <Recamara>
      <div style={{ position: 'absolute', left: 80, top: 1080, width: 920, height: 260, borderRadius: 30, background: '#8a5a3c' }} />
      {/* montaña de cobijas */}
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ position: 'absolute', left: 120 + i * 14, top: 1030 - i * 110 * press, width: 840 - i * 28, height: 130, borderRadius: 50, background: ['#7b4a2f', '#9b2f3a', '#6a3f27', '#3f5c8a', '#7b4a2f'][i] }} />
      ))}
      {/* solo se ve la cola con bandera blanca */}
      <div style={{ position: 'absolute', left: 760, top: 900 - Math.abs(Math.sin(t * 8)) * 20, transform: `rotate(${Math.sin(t * 10) * 20}deg)`, transformOrigin: 'bottom left' }}>
        <div style={{ width: 22, height: 170, background: '#6d4329', borderRadius: 8 }} />
        <div style={{ position: 'absolute', left: 22, top: 0, width: 130, height: 90, background: 'white', borderRadius: 6, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#e8132b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>SOS</div>
      </div>
      <Burst t={t} at={c.start + 0.5} text="¡AUXILIO!" top={260} size={110} rot={4} />
    </Recamara>
  );
};

const Solito: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  return (
    <Recamara>
      {/* cama enorme con el cobertor azul ligero */}
      <div style={{ position: 'absolute', left: 40, top: 860, width: 1000, height: 120, borderRadius: 30, background: '#f3f3f3' }} />
      <Box x={330} y={560} w={420} h={400}>
        <Shiba expr={lt > 1.6 ? 'alegre' : 'feliz'} blink={false} tail={0} />
      </Box>
      <div style={{ position: 'absolute', left: 0, top: 900, width: 1080, height: 520, background: 'linear-gradient(180deg,#9cc5ea,#7fb0de)', borderRadius: '80px 80px 0 0', boxShadow: 'inset 0 18px 0 rgba(255,255,255,0.25)' }} />
      <Floaters t={t} from={c.start + 0.6} x={620} y={620} emoji="💤" n={3} />
      <Pop t={t} at={c.w('sobra')} style={{ position: 'absolute', left: 120, top: 1140, transform: 'rotate(-4deg)' }}>
        <Pill bg={YELLOW} size={44}>¡y sobra cobija!</Pill>
      </Pop>
    </Recamara>
  );
};

export const HistoriaCobertor: React.FC = () => {
  const g = GU.cobertor;
  const esc: SceneDef[] = [
    { desde: 0, C: CobijaPesada },
    { desde: 1, C: Rescate },
    { desde: 2, C: ({ c }) => <EscenaProducto c={c} chipsAt={[c.w('ligero,'), c.w('suave'), c.w('calientito.')]} /> },
    { desde: 3, C: Solito },
    { desde: 4, C: ({ c }) => <EscenaPrecio c={c} at={{ rating: c.w('4.6'), precio: c.w('Hoy'), envio: c.w('envío') }} /> },
    { desde: 6, C: ({ c }) => <EscenaCierre c={c} envioAt={c.w('Envío', c.start + 0.3)} /> },
  ];
  return <Historia id="cobertor" g={g} frases={fCobertor} escenas={esc} />;
};

/* ====================== ÁRBOL ====================== */
const Gorro: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, g } = c;
  return (
    <Sala>
      <Box x={140} y={480} w={800} h={760}>
        <Shiba santaHat expr="decidido" tail={Math.sin(t * 10) * 15} />
      </Box>
      <Pop t={t} at={c.w('decorador')} style={{ position: 'absolute', left: 120, top: 1240, transform: 'rotate(-3deg)' }}>
        <Pill bg="#D6453D" color="white" size={44}>Decorador oficial 🎅</Pill>
      </Pop>
      <Gancho t={t} texto={g.gancho} />
    </Sala>
  );
};

const Chimuelo: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  const fall = interpolate(lt, [1.2, 1.7], [0, 1], clamp);
  return (
    <Sala>
      {/* árbol viejo y pelón */}
      <div style={{ position: 'absolute', left: 590, top: 420, width: 26, height: 860, background: '#6d4329' }} />
      {[
        [470, 560, -24],
        [620, 700, 22],
        [460, 880, -18],
      ].map(([x, y, r], i) => (
        <div key={i} style={{ position: 'absolute', left: x, top: y, width: 150, height: 34, borderRadius: 20, background: '#4c7a3a', transform: `rotate(${r}deg)` }} />
      ))}
      <div style={{ position: 'absolute', left: 620, top: 1000 + fall * 330, width: 150, height: 34, borderRadius: 20, background: '#4c7a3a', transform: `rotate(${22 + fall * 120}deg)` }} />
      <div style={{ position: 'absolute', left: 560, top: 370, fontSize: 80 }}>⭐</div>
      <Box x={20} y={760} w={560} h={540}>
        <Shiba santaHat expr={lt > 1.4 ? 'sorprendido' : 'frio'} />
      </Box>
      <Burst t={t} at={c.w('chimuelo.')} text="¡CHIMUELO!" top={200} size={100} />
    </Sala>
  );
};

// Árbol nuevo dibujado (las luces parpadean); Argos acaba enredado en las luces
const Armado: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  const casi = t >= c.w('Bueno,');
  const blink = t * 3;
  return (
    <Sala>
      <svg viewBox="0 0 600 900" style={{ position: 'absolute', left: 300, top: 260, width: 600, height: 900 }}>
        <rect x={280} y={780} width={40} height={90} fill="#6d4329" />
        {[0, 1, 2, 3].map((i) => (
          <polygon key={i} points={`${300},${60 + i * 170} ${110 - i * 20},${300 + i * 170} ${490 + i * 20},${300 + i * 170}`} fill={['#2f8a3e', '#2a7d38', '#257032', '#1f632c'][i]} />
        ))}
        <path d="M170 340 Q300 400 430 330 M140 520 Q300 580 460 500 M120 690 Q300 750 480 670" stroke="#3aa64b" strokeWidth={14} fill="none" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = 150 + ((i * 97) % 300);
          const y = 260 + ((i * 53) % 500);
          return <circle key={i} cx={x} cy={y} r={9} fill={['#FFD400', '#E0475B', '#4FB3F0', '#fff2a8'][i % 4]} opacity={(Math.floor(blink) + i) % 2 ? 1 : 0.3} />;
        })}
        <text x={300} y={70} textAnchor="middle" fontSize={90}>⭐</text>
      </svg>
      <Box x={casi ? 60 : -500} y={820} w={520} h={500} style={{ transition: 'none' }}>
        <Shiba santaHat lights={casi ? 1 : 0} blink2={blink} expr={casi ? 'sorprendido' : 'alegre'} tail={Math.sin(t * 12) * 20} />
      </Box>
      {!casi && (
        <Box x={interpolate(lt, [0, 0.6], [-500, 40], clamp)} y={820} w={520} h={500}>
          <Shiba santaHat expr="alegre" tail={Math.sin(t * 12) * 20} />
        </Box>
      )}
      <Burst t={t} at={c.w('casi.')} text="…BUENO, CASI 😅" top={140} size={84} />
    </Sala>
  );
};

export const HistoriaArbol: React.FC = () => {
  const g = GU.arbol;
  const esc: SceneDef[] = [
    { desde: 0, C: Gorro },
    { desde: 1, C: Chimuelo },
    { desde: 2, C: ({ c }) => <EscenaProducto c={c} chipsAt={[c.w('1.3'), c.w('luces'), c.w('guirnalda.')]} /> },
    { desde: 3, C: Armado },
    { desde: 4, C: ({ c }) => <EscenaPrecio c={c} at={{ rating: c.w('Más'), precio: c.w('70%'), envio: c.w('envío') }} /> },
    { desde: 5, C: ({ c }) => <EscenaCierre c={c} envioAt={c.w('Envío', c.start + 0.3)} props={{ santaHat: true }} /> },
  ];
  return <Historia id="arbol" g={g} frases={fArbol} escenas={esc} />;
};

/* ====================== BOTAS ====================== */
const Bodega: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg,#c9d3dc 0%,#b7c2cc 70%,#8e989f 70%,#7d868c 100%)' }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ position: 'absolute', left: 40 + i * 340, top: 300, width: 300, height: 860, border: '10px solid #e08a2e', borderTop: 'none', borderBottom: 'none' }}>
        {[0, 1, 2].map((j) => (
          <div key={j} style={{ position: 'absolute', left: 0, right: 0, top: 220 + j * 260, height: 14, background: '#e08a2e' }} />
        ))}
        <div style={{ position: 'absolute', left: 30, top: 120, width: 110, height: 96, background: '#c49a6c' }} />
        <div style={{ position: 'absolute', left: 150, top: 380, width: 110, height: 96, background: '#c49a6c' }} />
      </div>
    ))}
    {children}
  </AbsoluteFill>
);

const DePie: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, g } = c;
  const sway = Math.sin(t * 2.2) * 3;
  return (
    <Bodega>
      <Box x={170} y={380} w={740} h={1300} style={{ transform: `rotate(${sway}deg)`, transformOrigin: 'bottom center' }}>
        <Humano mood="cansado" hoodie="#5d6b78" vest />
      </Box>
      <Pop t={t} at={c.w('pie.')} style={{ position: 'absolute', left: 70, top: 1220, transform: 'rotate(-4deg)' }}>
        <Pill bg="white" size={46}>⏰ 10 horas de pie</Pill>
      </Pop>
      <Gancho t={t} texto={g.gancho} />
    </Bodega>
  );
};

const Queso: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  const toe = Math.sin(t * 8) * 8;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#fff1cf,#ffd98a)' }}>
      {/* zapato viejo lleno de hoyos */}
      <svg viewBox="0 0 700 420" style={{ position: 'absolute', left: 140, top: 360, width: 800, height: 480, transform: `rotate(${Math.sin(t * 3) * 2}deg)` }}>
        <path d="M40 300 Q40 140 170 120 L330 110 Q380 210 520 220 Q660 230 660 320 L660 360 Q350 380 40 360 Z" fill="#6b4a32" />
        <rect x={40} y={340} width={620} height={40} rx={18} fill="#2f241c" />
        {[[160, 220, 26], [250, 280, 20], [380, 270, 30], [470, 300, 18], [560, 280, 24], [210, 180, 14]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#f6d27a" />
        ))}
        {/* dedo asomándose */}
        <g transform={`translate(0 ${toe})`}>
          <ellipse cx={600} cy={250} rx={30} ry={26} fill="#D29A78" />
          <ellipse cx={612} cy={244} rx={12} ry={10} fill="#f3c2ad" />
        </g>
      </svg>
      <div style={{ position: 'absolute', right: 70, top: 220, fontSize: 170, transform: `rotate(${10 + Math.sin(t * 4) * 6}deg)` }}>🧀</div>
      {/* olor */}
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: 'absolute', left: 300 + i * 160, top: 320 - ((lt * 120 + i * 60) % 200), fontSize: 70, opacity: 0.8 }}>
          〰️
        </div>
      ))}
      <Box x={40} y={840} w={600} h={560}>
        <Shiba expr={lt > 1.4 ? 'alegre' : 'sorprendido'} tail={Math.sin(t * 12) * 20} />
      </Box>
      <Burst t={t} at={c.w('queso.')} text="¡JAJAJA!" top={120} size={100} />
    </AbsoluteFill>
  );
};

const Feliz: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  return (
    <Sala>
      <Box x={420} y={560} w={600} h={1100}>
        <Humano mood="feliz" hoodie="#5d6b78" vest />
      </Box>
      <Box x={40} y={880} w={520} h={500}>
        <Shiba expr={lt > 0.8 ? 'enamorado' : 'feliz'} tail={Math.sin(t * 16) * 28} />
      </Box>
      <Floaters t={t} from={c.start + 0.4} x={180} y={900} emoji="❤️" />
      <Pop t={t} at={c.w('desmaya')} style={{ position: 'absolute', left: 80, top: 330, transform: 'rotate(-4deg)' }}>
        <Pill bg={YELLOW} size={44}>Argos ya no se desmaya 😂</Pill>
      </Pop>
    </Sala>
  );
};

export const HistoriaBotas: React.FC = () => {
  const g = GU.botas;
  const esc: SceneDef[] = [
    { desde: 0, C: DePie },
    { desde: 1, C: Queso },
    { desde: 2, C: ({ c }) => <EscenaProducto c={c} chipsAt={[c.w('industriales'), c.w('casquillo.'), c.w('casquillo.') + 0.5]} /> },
    { desde: 3, C: Feliz },
    { desde: 4, C: ({ c }) => <EscenaPrecio c={c} at={{ rating: c.w('4.7'), precio: c.w('Hoy'), envio: c.w('envío') }} /> },
    { desde: 6, C: ({ c }) => <EscenaCierre c={c} envioAt={c.w('Envío', c.start + 0.3)} /> },
  ];
  return <Historia id="botas" g={g} frases={fBotas} escenas={esc} />;
};

/* ====================== OTTOCAST ====================== */
const Coche: React.FC<{ children?: React.ReactNode; t: number }> = ({ children, t }) => (
  <AbsoluteFill style={{ background: '#2b2f3a' }}>
    {/* parabrisas con camino */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 760, background: 'linear-gradient(180deg,#8fd0ff,#cdeeff)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 460, height: 300, background: '#7bbf6a' }} />
      <div style={{ position: 'absolute', left: 300, right: 300, top: 460, height: 300, background: '#555', clipPath: 'polygon(45% 0,55% 0,100% 100%,0 100%)' }} />
      {[0, 1, 2].map((i) => {
        const p = ((t * 0.8 + i / 3) % 1);
        return <div key={i} style={{ position: 'absolute', left: 530 - p * 10, top: 470 + p * 290, width: 20 + p * 30, height: 20 + p * 60, background: '#ffe36b' }} />;
      })}
    </div>
    {/* tablero */}
    <div style={{ position: 'absolute', left: -40, right: -40, top: 700, height: 300, background: '#1d2028', borderRadius: '0 0 120px 120px' }} />
    {children}
  </AbsoluteFill>
);

const Copiloto: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, g } = c;
  return (
    <Coche t={t}>
      {/* asiento */}
      <div style={{ position: 'absolute', left: 260, top: 880, width: 600, height: 900, borderRadius: 80, background: '#3d4352' }} />
      <Box x={180} y={700} w={760} h={720}>
        <Shiba sunglasses expr="feliz" tail={Math.sin(t * 12) * 20} headTilt={Math.sin(t * 4) * 4} />
      </Box>
      <Pop t={t} at={c.w('copiloto')} style={{ position: 'absolute', left: 80, top: c.ig ? 1110 : 1240, transform: 'rotate(-4deg)' }}>
        <Pill bg={YELLOW} size={44}>Copiloto oficial 😎</Pill>
      </Pop>
      <Gancho t={t} texto={g.gancho} />
    </Coche>
  );
};

const Enredado: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  return (
    <Coche t={t}>
      <div style={{ position: 'absolute', left: 260, top: 880, width: 600, height: 900, borderRadius: 80, background: '#3d4352' }} />
      <Box x={180} y={700} w={760} h={720} style={{ transform: `rotate(${Math.sin(t * 14) * 4}deg)` }}>
        <Shiba cable expr={lt > 1 ? 'sorprendido' : 'decidido'} />
      </Box>
      <Burst t={t} at={c.w('enredado')} text="¡OTRA VEZ EL CABLE!" top={160} size={74} />
    </Coche>
  );
};

const Musica: React.FC<{ c: Ctx }> = ({ c }) => {
  const { t, lt } = c;
  const bob = Math.abs(Math.sin(t * 7)) * 18;
  return (
    <Coche t={t}>
      {/* pantalla del auto con reproductor (genérico) */}
      <div style={{ position: 'absolute', left: 300, top: 740, width: 480, height: 250, borderRadius: 24, background: '#0f1218', border: '6px solid #3a3f4c', display: 'flex', alignItems: 'center', gap: 22, padding: '0 26px', boxSizing: 'border-box' }}>
        <div style={{ width: 150, height: 150, borderRadius: 16, background: 'linear-gradient(135deg,#ff8a3d,#e8132b)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80 }}>🎵</div>
        <div style={{ flex: 1 }}>
          <div style={{ height: 22, width: '80%', borderRadius: 8, background: '#e9e9e9', marginBottom: 14 }} />
          <div style={{ height: 18, width: '55%', borderRadius: 8, background: '#7c8391', marginBottom: 26 }} />
          <div style={{ height: 10, borderRadius: 6, background: '#3a3f4c' }}>
            <div style={{ height: 10, width: `${(lt * 12) % 100}%`, borderRadius: 6, background: '#00c2ff' }} />
          </div>
        </div>
      </div>
      <Box x={330} y={1010 - bob} w={520} h={480}>
        <Shiba sunglasses expr="alegre" headTilt={Math.sin(t * 7) * 8} tail={Math.sin(t * 14) * 25} />
      </Box>
      <Floaters t={t} from={c.start + 0.3} x={120} y={1120} emoji="🎶" />
      <Pop t={t} at={c.w('cables,')} style={{ position: 'absolute', left: 80, top: 160, transform: 'rotate(-4deg)' }}>
        <Pill bg="white" size={46}>Sin cables ✨</Pill>
      </Pop>
    </Coche>
  );
};

export const HistoriaOttocast: React.FC<{ ig?: boolean }> = ({ ig }) => {
  const g = GU.ottocast;
  const esc: SceneDef[] = [
    { desde: 0, C: Copiloto },
    { desde: 1, C: Enredado },
    { desde: 2, C: ({ c }) => <EscenaProducto c={c} chipsAt={[c.w('inalámbrico'), c.w('CarPlay'), c.w('Android')]} /> },
    { desde: 3, C: Musica },
    {
      desde: 4,
      C: ({ c }) => <EscenaPrecio c={c} at={{ rating: c.w('4.6'), precio: c.w('57%'), envio: c.w('envío'), extra: c.w('3') }} extra="3 meses sin intereses" />,
    },
    { desde: 6, C: ({ c }) => <EscenaCierre c={c} envioAt={c.w('Envío', c.start + 0.3)} props={{ sunglasses: true }} /> },
  ];
  return <Historia id="ottocast" g={g} frases={fOttocast} escenas={esc} ig={ig} />;
};

export const HISTORIAS = [
  { id: 'HistoriaCobertor', C: HistoriaCobertor, f: fCobertor },
  { id: 'HistoriaArbol', C: HistoriaArbol, f: fArbol },
  { id: 'HistoriaBotas', C: HistoriaBotas, f: fBotas },
  { id: 'HistoriaOttocast', C: HistoriaOttocast, f: fOttocast },
  { id: 'HistoriaOttocastIG', C: () => <HistoriaOttocast ig />, f: fOttocast },
];
