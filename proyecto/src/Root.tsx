import React from 'react';
import { Composition } from 'remotion';
import { Cobertor, FPS, TOTAL_FRAMES } from './Cobertor';
import { CobertorIA } from './CobertorIA';
import { Perrito, P_FPS, P_FRAMES } from './perrito/Perrito';
import { HISTORIAS, durationOf } from './historias/stories';
import { Perfil, PortadaFacebook, BannerYouTube } from './branding/Branding';
import { PortadasVideos } from './branding/Portadas';

export const Root: React.FC = () => (
  <>
    <Composition id="Cobertor" component={Cobertor} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CobertorIA" component={CobertorIA} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="Perrito" component={Perrito} durationInFrames={P_FRAMES} fps={P_FPS} width={1080} height={1920} />
    <PortadasVideos />
    <Composition id="Perfil" component={Perfil} durationInFrames={1} fps={30} width={1080} height={1080} />
    <Composition id="PortadaFacebook" component={PortadaFacebook} durationInFrames={1} fps={30} width={1640} height={624} />
    <Composition id="BannerYouTube" component={BannerYouTube} durationInFrames={1} fps={30} width={2560} height={1440} />
    {HISTORIAS.map((h) => (
      <Composition key={h.id} id={h.id} component={h.C} durationInFrames={durationOf(h.f)} fps={30} width={1080} height={1920} />
    ))}
  </>
);
