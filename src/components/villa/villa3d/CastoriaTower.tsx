"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, useGLTF } from "@react-three/drei";
import { Text } from "@/components/villa/villa3d/SignText";
import * as THREE from "three";
import { BUILDING, VENUES, wx } from "@/data/venues";
import { CharacterMarkers } from "@/components/villa/villa3d/CharacterMarkers";
import { ElevatorShaft } from "@/components/villa/villa3d/ElevatorShaft";
import { Debug3DHud } from "@/components/villa/villa3d/characters/Debug3DHud";
import { walkPoseRef } from "@/lib/walkPose";
import type { Quality } from "@/components/villa/villa3d/quality";
import { paintLayers } from "@/components/villa/villa3d/surfaceLayers";
import { drawMoonShadow, PlanarMirror } from "@/components/villa/villa3d/towerPasses";
import {
  lakeMaterial,
  mistMaterial,
  shared,
  towerMaterial,
  WATER_Y,
  type TowerMaterial,
} from "@/components/villa/villa3d/towerSurface";

/** Built and light-baked by blender/build.py, materials tagged by blender/surface.py. */
const MODEL = "/models/castoria-tower-pbr.glb";

/** Interior mesh groups by floor index. */
const INTERIORS = ["cafe", "gym", "villa", "sky"] as const;

interface TowerParts {
  group: THREE.Group;
  solid: THREE.Mesh[];
  rocks: TowerMesh[];
  interiors: TowerMesh[][];
  rooms: [TowerMesh, number][];
  all: TowerMesh[];
}
type TowerMesh = THREE.Mesh<THREE.BufferGeometry, TowerMaterial>;

/** Dress the loaded geometry in the lit surface materials. */
function assemble(source: THREE.Object3D, quality: Quality): TowerParts {
  const parts: TowerParts = {
    group: new THREE.Group(),
    solid: [],
    rocks: [],
    interiors: [[], [], [], []],
    rooms: [],
    all: [],
  };
  source.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const [part, kind] = o.name.split("_");
    const floor = INTERIORS.indexOf(part as (typeof INTERIORS)[number]);
    const room = floor >= 0 && floor < 3;
    const mesh: TowerMesh = new THREE.Mesh(
      o.geometry,
      towerMaterial(part, kind, room, {
        taps: [4, 6, 14][quality],
        mirror: quality > 0,
        fast: quality < 2,
      }),
    );
    mesh.name = o.name;
    mesh.position.copy(o.position);
    mesh.scale.copy(o.scale);
    mesh.renderOrder = kind === "glass" ? 5 : 0;
    parts.group.add(mesh);
    parts.all.push(mesh);
    if (part === "rocks") parts.rocks.push(mesh);
    else if (kind !== "glass" && kind !== "glow") parts.solid.push(mesh);
    if (room && kind !== "glow") {
      parts.rooms.push([mesh, mesh.material.uniforms.uGain.value]);
    }
    if (floor >= 0) parts.interiors[floor].push(mesh);
  });
  return parts;
}

function animate(parts: TowerParts, time: number, eye: THREE.Vector3) {
  const visiting = eye.x > BUILDING.x0 && eye.x < BUILDING.x1 && eye.z > BUILDING.z0 && eye.z < BUILDING.z1 && eye.y < BUILDING.floorH * 3;
  for (const [mesh, gain] of parts.rooms) {
    // Rooms glow through the glass from outside; inside, light is natural.
    mesh.material.uniforms.uGain.value = visiting ? gain : gain * 2.2;
  }
  for (const m of parts.all) m.material.uniforms.uInside.value = visiting ? 1 : 0;
  for (const r of parts.rocks) {
    const bob = Math.sin(time * 0.5) * 0.28;
    r.userData.baseY ??= r.position.y;
    r.position.y = r.userData.baseY + bob;
    r.material.uniforms.uBob.value = bob;
  }
  // Solid ceilings hide the other storeys, so only draw the one being visited.
  const pose = walkPoseRef.current;
  const level = pose ? pose.y / BUILDING.floorH : -1;
  const settled = pose !== null && Math.abs(level - Math.round(level)) < 0.02;
  parts.interiors.forEach((meshes, i) => {
    const show = !settled || Math.round(level) === i;
    for (const m of meshes) m.visible = show;
  });
  return settled ? Math.round(level) : -1;
}

/** Height of the walkable surface on each storey, from tower.py. */
const FLOOR_TOP = [0.03, 0.025, 0.012, 0.03];

function TowerModel({ quality }: { quality: Quality }) {
  const { scene } = useGLTF(MODEL, false, false);
  const gl = useThree((s) => s.gl);
  const parts = useMemo(() => assemble(scene, quality), [scene, quality]);
  const lake = useRef<THREE.Group>(null);

  // Textures and the moon shadow are painted once, on the graphics card
  useLayoutEffect(() => {
    const layers = paintLayers(gl, quality === 0 ? 256 : 512);
    shared.uLayers.value = layers.texture;
    const shadow = drawMoonShadow(gl, parts.solid, quality === 0 ? 1024 : 2048);
    return () => {
      shared.uLayers.value = null;
      shared.uShadowMap.value = null;
      layers.dispose();
      shadow.depthTexture?.dispose();
      shadow.dispose();
      for (const m of parts.all) m.material.dispose();
    };
  }, [gl, parts, quality]);

  const mirror = useMemo(
    () => (quality > 0 ? new PlanarMirror(quality === 2 ? 1024 : 512) : null),
    [quality],
  );
  useEffect(
    () => () => {
      shared.uMirror.value = null;
      shared.uMirrorPlane.value.y = 0;
      mirror?.dispose();
    },
    [mirror],
  );

  useFrame((s) => {
    shared.uTime.value = s.clock.elapsedTime;
    const camera = s.camera as THREE.PerspectiveCamera;
    const storey = animate(parts, s.clock.elapsedTime, camera.position);
    const walking = walkPoseRef.current !== null;
    if (lake.current) lake.current.visible = !walking || storey === 3;
    if (!mirror) return;
    // One mirror, put to use where the visitor is: the lake or the floor
    const y = walking ? storey * BUILDING.floorH + FLOOR_TOP[Math.max(storey, 0)] : WATER_Y;
    shared.uMirrorPlane.value.x = y;
    const inRooms = storey >= 0 && storey < 3;
    let drawn = false;
    if (!walking) {
      // Only what the water can see: the outside and the lit windows
      const hidden = parts.interiors.flat().filter((m) => m.visible && !m.name.endsWith("_glow"));
      for (const m of hidden) m.visible = false;
      drawn = mirror.render(gl, parts.group, camera, y);
      for (const m of hidden) m.visible = true;
    } else if (inRooms) {
      drawn = mirror.render(gl, s.scene, camera, y);
    }
    shared.uMirror.value = mirror.target.texture;
    shared.uMirrorPlane.value.y = drawn ? 1 : 0;
  });

  return (
    <>
      <primitive object={parts.group} dispose={null} />
      <group ref={lake}>
        <Lake sheets={quality + 1} />
      </group>
    </>
  );
}

/** Still water far below, with mist drifting over it. */
function Lake({ sheets }: { sheets: number }) {
  const water = useMemo(() => lakeMaterial(), []);
  const mist = useMemo(() => mistMaterial(), []);
  useEffect(
    () => () => {
      water.dispose();
      mist.dispose();
    },
    [water, mist],
  );
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={WATER_Y} material={water} renderOrder={1}>
        <circleGeometry args={[800, 64]} />
      </mesh>
      {Array.from({ length: sheets }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position-y={WATER_Y + 1.2 + i * 1.9} material={mist} renderOrder={2 + i}>
          <circleGeometry args={[76, 40]} />
        </mesh>
      ))}
    </>
  );
}

/** The lit directory on the front wall: choose a floor to walk into it. */
function DirectoryButtons() {
  const [hover, setHover] = useState(-1);
  const row = 2.125;
  return (
    <group position={[BUILDING.cx + 14.6, 0.75, BUILDING.z1 + 0.27]}>
      {INTERIORS.map((id, i) => (
        <mesh
          key={id}
          position={[0, row * (i + 0.5), 0]}
          onClick={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "";
            window.dispatchEvent(
              new CustomEvent("cc-enter-building-floor", {
                detail: { floor: i },
              }),
            );
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(i);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHover((h) => (h === i ? -1 : h));
            document.body.style.cursor = "";
          }}
        >
          <planeGeometry args={[6.9, row - 0.06]} />
          <meshBasicMaterial
            color="#ff9a4d"
            transparent
            opacity={hover === i ? 0.16 : 0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function RoomLabels() {
  return VENUES.map((v) => {
    const x = wx(v.x + v.w / 2);
    const z = v.y < 422 ? -6.2 : 6.2;
    return (
      <Billboard key={v.id} position={[x, 2.72, z]}>
        <Text
          fontSize={0.19}
          color="#fff0dc"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.05}
          outlineWidth={0.014}
          outlineColor="#1a1018"
        >
          {v.name}
        </Text>
      </Billboard>
    );
  });
}

const flameGeo = new THREE.ConeGeometry(0.06, 0.3, 6).translate(0, 0.15, 0);
const flameMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color(2.6, 0.95, 0.22),
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

/** A row of flickering flames. `along` is the length of the hearth. */
function Flames({
  position,
  along,
  axis,
}: {
  position: [number, number, number];
  along: number;
  axis: "x" | "z";
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = Math.round(along / 0.11);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((s) => {
    const im = ref.current;
    if (!im) return;
    const t = s.clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1) - 0.5) * along;
      dummy.position.set(axis === "x" ? d : 0, 0, axis === "z" ? d : 0);
      dummy.scale.set(
        1,
        0.6 + 0.35 * Math.sin(t * 7.3 + i * 2.1) + 0.22 * Math.sin(t * 12.7 + i * 4.7),
        1,
      );
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[flameGeo, flameMat, n]}
      position={position}
      frustumCulled={false}
    />
  );
}

const DANCE = ["#ff4d8d", "#7d3dff", "#3d6bff", "#ff8a3d"].map(
  (c) => new THREE.Color(c),
);

function DanceFloor() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const ball = useRef<THREE.Mesh>(null);
  const last = useRef(-1);
  const color = useMemo(() => new THREE.Color(), []);
  const nx = 7;
  const nz = 4;

  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    for (let i = 0; i < nx * nz; i++) {
      m.setPosition((Math.floor(i / nx) - 1.5) * 0.74, 0, ((i % nx) - 3) * 0.74);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((s) => {
    if (ball.current) ball.current.rotation.y = s.clock.elapsedTime * 0.75;
    const im = ref.current;
    const step = Math.floor(s.clock.elapsedTime / 0.6);
    if (!im || step === last.current) return;
    last.current = step;
    for (let i = 0; i < nx * nz; i++) {
      const a = i % nx;
      const b = Math.floor(i / nx);
      color
        .copy(DANCE[(a * 2 + b * 3 + step) % DANCE.length])
        .multiplyScalar((a + b + step) % 3 === 0 ? 1.1 : 0.3);
      im.setColorAt(i, color);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });

  return (
    <group position={[-4.98, 0, 8.55]}>
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, nx * nz]}
        rotation={[0, Math.PI / 2, 0]}
        position={[0, 0.014, 0]}
      >
        <boxGeometry args={[0.7, 0.012, 0.7]} />
        <meshBasicMaterial />
      </instancedMesh>
      <mesh ref={ball} position={[0, 2.45, 0]}>
        <icosahedronGeometry args={[0.24, 2]} />
        <meshStandardMaterial color="#dcd8ff" metalness={1} roughness={0.18} flatShading />
      </mesh>
    </group>
  );
}

export function CastoriaTower({ quality }: { quality: Quality }) {
  // One boundary: nobody appears before there is a floor under them.
  return (
    <Suspense fallback={null}>
      <TowerModel quality={quality} />
      <DirectoryButtons />
      <ElevatorShaft shell={false} />
      <group position={[0, BUILDING.loungeY, 0]}>
        <RoomLabels />
        <DanceFloor />
        <Flames position={[18.57, 0.44, -1.6]} along={2.5} axis="z" />
        <Flames position={[-15.22, 0.39, -8.64]} along={1.2} axis="x" />
        <CharacterMarkers />
        <Debug3DHud />
      </group>
    </Suspense>
  );
}

useGLTF.preload(MODEL, false, false);
