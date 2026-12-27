import type { ComponentProps } from "react";
import { Text as DreiText } from "@react-three/drei";

/** Orbitron runs wider than the default 3D font, so signs keep their old width */
const FIT = 0.84;

/** 3D lettering in the site font */
export function Text({ fontSize = 1, ...props }: ComponentProps<typeof DreiText>) {
  return (
    <DreiText font="/fonts/orbitron-600.ttf" fontSize={fontSize * FIT} {...props} />
  );
}
