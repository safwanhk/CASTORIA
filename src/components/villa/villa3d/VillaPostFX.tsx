"use client";

import {
  Bloom,
  EffectComposer,
  N8AO,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { Quality } from "@/components/villa/villa3d/quality";

/**
 * Camera finish: glow around lights, film colour (ACES) and, on real graphics
 * cards, screen-space contact shadows on top of the ones baked into the model.
 * Weak devices skip it while walking and get the same film colour directly.
 */
export function VillaPostFX({
  enabled,
  walking,
  quality,
}: {
  enabled: boolean;
  walking: boolean;
  quality: Quality;
}) {
  if (!enabled || (walking && quality === 0)) return null;
  return (
    <EffectComposer enableNormalPass={false} multisampling={quality === 2 ? 4 : 2}>
      {quality === 2 ? (
        <N8AO
          halfRes
          quality="performance"
          aoRadius={walking ? 0.7 : 2.2}
          distanceFalloff={walking ? 0.6 : 1.2}
          intensity={walking ? 1.6 : 2.2}
          color="#05030f"
        />
      ) : (
        <></>
      )}
      <Bloom
        luminanceThreshold={0.95}
        luminanceSmoothing={0.35}
        intensity={walking ? 0.28 : 0.36}
        radius={0.6}
        mipmapBlur
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.28} darkness={0.36} />
    </EffectComposer>
  );
}
