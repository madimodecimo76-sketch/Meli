import React from 'react';
import { Composition, Still } from 'remotion';
import { Top5, Top5H, Top5Corto, TOP5_FPS, TOP5_FRAMES, framesCorto, Personaje } from './Top5';
import { PortadaCorto, MiniaturaTop5 } from './Portadas5';

const PortadaK: React.FC<{ k: string }> = ({ k }) => <PortadaCorto k={k} Personaje={Personaje} />;
const Miniatura: React.FC = () => <MiniaturaTop5 Personaje={Personaje} />;
const KS = ['n5', 'n4', 'n3', 'n2', 'n1'];

export const RegistroTop5: React.FC = () => (
  <>
    <Composition id="Top5Novio" component={Top5} durationInFrames={TOP5_FRAMES} fps={TOP5_FPS} width={1080} height={1920} />
    <Composition id="Top5Novio-16x9" component={Top5H} durationInFrames={TOP5_FRAMES} fps={TOP5_FPS} width={1920} height={1080} />
    <Still id="Top5Novio-Miniatura" component={Miniatura} width={1280} height={720} />
    {KS.map((k) => (
      <React.Fragment key={k}>
        <Composition id={`Top5Corto-${k}`} component={Top5Corto} defaultProps={{ k }} durationInFrames={framesCorto(k)} fps={TOP5_FPS} width={1080} height={1920} />
        <Still id={`Top5Corto-${k}-Portada`} component={PortadaK} defaultProps={{ k }} width={1080} height={1920} />
      </React.Fragment>
    ))}
  </>
);
