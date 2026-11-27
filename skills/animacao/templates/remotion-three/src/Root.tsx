import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/cartoon/Bridge";
import { FPS } from "./videos/cartoon/story";
import { FxSheet, FxLab } from "./fx/FxSheet";
import { Atuacao, ATUACAO_FRAMES } from "./videos/atuacao/Atuacao";
import { Torso3DDemo, TORSO3D_FRAMES } from "./videos/atuacao/Torso3D";
// Demonstração técnica herdada da ponte. Substitua história, elenco e layout antes de produzir outro vídeo.
export const Root: React.FC = () => (
  <>
    <Composition id="CartoonShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={FPS} width={1080} height={1920} />
    {/* FX por shader: FxSheet vira pack de sprites (fx-pack.mjs); FxLab é a folha de conferência de FX e luz */}
    <Composition id="FxSheet" component={FxSheet} durationInFrames={30} fps={30} width={512} height={512} />
    {/* Atuacao: demonstração/fixture das travas de braço, giro ao parar e rosto (src/videos/atuacao/Atuacao.tsx) */}
    <Composition id="Atuacao" component={Atuacao} durationInFrames={ATUACAO_FRAMES} fps={30} width={1920} height={1080} />
    {/* Torso3D: card 2D x torso 3D com a câmera orbitando (src/videos/atuacao/Torso3D.tsx; inputProps corpo/az) */}
    <Composition id="Torso3D" component={Torso3DDemo} durationInFrames={TORSO3D_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FxLab" component={FxLab} durationInFrames={120} fps={30} width={1080} height={1920} />
  </>
);
