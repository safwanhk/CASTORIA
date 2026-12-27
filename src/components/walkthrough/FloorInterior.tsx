"use client";

import { Billboard, Stars } from "@react-three/drei";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import { CastModel, hasCastModel } from "@/components/characters/CastModel";
import { Text } from "@/components/villa/villa3d/SignText";
import { useWorld } from "@/context/WorldContext";
import type { FloorSpace } from "@/data/floorSpaces";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { Character } from "@/lib/types";

const PROP_COLOR: Record<string, string> = {
  booth: "#3b2590",
  stage: "#4a2fb0",
  sofa: "#5a3fd0",
  bar: "#3d2a86",
  plant: "#2f8f63",
  pillar: "#43309c",
};

/** The near side of a zone, or of the stage standing on it. */
function frontEdge(space: FloorSpace, zone: FloorSpace["zones"][number]) {
  const stage = space.props.find(
    (p) => p.kind === "stage" && Math.abs(p.x - zone.x) < p.w / 2 && Math.abs(p.z - zone.z) < p.d / 2,
  );
  return Math.max(zone.z + zone.d / 2, stage ? stage.z + stage.d / 2 : -Infinity);
}

/** Body bottom, body height, wick reach: all as shares of the screen. */
const CANDLES = [
  [0.2, 0.18], [0.3, 0.2], [0.24, 0.14], [0.36, 0.22], [0.5, 0.16], [0.42, 0.14], [0.52, 0.26],
];

function ScreenChart({ w, h, d }: { w: number; h: number; d: number }) {
  return CANDLES.map(([low, tall], i) => {
    const color = i === 2 || i === 5 ? "#f0566b" : "#35c98d";
    const x = w * (-0.39 + i * 0.13);
    const y = h * (low + tall / 2 - 0.5);
    return (
      <group key={low} position={[x, y, d / 2 + 0.01]}>
        <mesh>
          <boxGeometry args={[w * 0.07, h * tall, 0.02]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[w * 0.008, h * (tall + 0.16), 0.015]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
    );
  });
}

/** Three walls and a roof, open to the room, with a lit edge. */
function Booth({ w, h, d, neon }: { w: number; h: number; d: number; neon: THREE.Material }) {
  const wall = <meshStandardMaterial color={PROP_COLOR.booth} roughness={0.7} />;
  return (
    <>
      <mesh position={[0, 0, -d / 2 + 0.05]}>
        <boxGeometry args={[w, h, 0.1]} />
        {wall}
      </mesh>
      <mesh position={[0, h / 2 - 0.05, 0]}>
        <boxGeometry args={[w, 0.1, d]} />
        {wall}
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (w / 2 - 0.05), 0, 0]}>
          <mesh>
            <boxGeometry args={[0.1, h, d]} />
            {wall}
          </mesh>
          <mesh position={[0, 0, d / 2]} material={neon}>
            <boxGeometry args={[0.05, h, 0.04]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h / 2 - 0.05, d / 2]} material={neon}>
        <boxGeometry args={[w, 0.05, 0.04]} />
      </mesh>
      <pointLight position={[0, h * 0.3, d * 0.35]} intensity={5} distance={3.4} color="#ffd9bd" />
    </>
  );
}

type Spot = { x: number; y: number; z: number; turn: number };

/** Stand residents in their zones, clear of furniture, walls, the visitor and each other. */
function placeResidents(space: FloorSpace): Spot[] {
  const spots: Spot[] = [];
  // Where someone appears from the entrance, so nobody hides behind a housemate
  const bearing = (x: number, z: number) =>
    Math.atan2(x - space.spawn.x, space.spawn.z - z);
  // Furniture between the entrance and this spot would cut someone in half
  const hidden = (x: number, z: number) =>
    space.props.some((p) => {
      if (p.kind === "stage" || p.h < 0.5 || p.z < z + 0.5 || p.z > space.spawn.z) return false;
      const reach = Math.hypot(p.x - space.spawn.x, p.z - space.spawn.z);
      return (
        Math.abs(bearing(x, z) - bearing(p.x, p.z)) < Math.atan((p.w / 2 + 0.45) / reach)
      );
    });
  const free = (x: number, z: number, strict: boolean) =>
    Math.abs(x) < space.halfW - 1 &&
    Math.abs(z) < space.halfD - 1 &&
    Math.hypot(x - space.spawn.x, z - space.spawn.z) > 3 &&
    (!strict || (!hidden(x, z) && Math.abs(bearing(x, z)) < 0.78)) &&
    spots.every(
      (s) =>
        Math.hypot(x - s.x, z - s.z) > 1.5 &&
        Math.abs(bearing(x, z) - bearing(s.x, s.z)) > (strict ? 0.15 : 0.09),
    ) &&
    space.props.every(
      (p) =>
        p.kind === "stage" ||
        (p.kind === "booth" && Math.hypot(x - p.x, z - p.z) < 0.3) ||
        Math.abs(x - p.x) > p.w / 2 + 0.6 ||
        Math.abs(z - p.z) > p.d / 2 + 0.6,
    );

  space.residents.forEach((_, i) => {
    const zone = space.zones[i % space.zones.length];
    // Spiral out from the middle of the zone until there is room; in a crowded
    // room the second round only asks for a spot nobody else has
    for (let step = 0; step < 320; step++) {
      const strict = step < 160;
      const angle = step * 2.4 + i;
      const reach = Math.sqrt(step % 160) * 0.5;
      const x = zone.x + Math.cos(angle) * reach;
      const z = zone.z + Math.sin(angle) * reach;
      if (!free(x, z, strict)) continue;
      const stage = space.props.find(
        (p) =>
          p.kind === "stage" &&
          Math.abs(x - p.x) < p.w / 2 &&
          Math.abs(z - p.z) < p.d / 2,
      );
      spots.push({
        x,
        y: stage?.h ?? 0,
        z,
        turn: Math.atan2(space.spawn.x - x, space.spawn.z - z),
      });
      return;
    }
    spots.push({ x: zone.x, y: 0, z: zone.z, turn: 0 });
  });
  return spots;
}

function Resident({ character, spot }: { character: Character; spot: Spot }) {
  const { openCharacter } = useWorld();
  const { market } = useLiveMarket();
  const change = market[character.id]?.change24h ?? 0;

  return (
    <group
      position={[spot.x, spot.y, spot.z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.dataset.aim = character.id;
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        delete document.body.dataset.aim;
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        document.body.dataset.aim = character.id;
        document.exitPointerLock?.();
        openCharacter(character.id);
      }}
    >
      <group rotation={[0, spot.turn, 0]}>
        <CastModel id={character.id} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.5, 0.56, 48]} />
        <meshBasicMaterial color={character.color} toneMapped={false} />
      </mesh>
      <Billboard position={[0, 2.16, 0]}>
        <Text fontSize={0.17} anchorY="bottom" color="#ffffff">
          {character.name}
        </Text>
        <Text
          fontSize={0.12}
          anchorY="top"
          position={[0, -0.03, 0]}
          color={change < 0 ? "#ff9c9c" : "#7eeabb"}
        >
          {`${change > 0 ? "+" : ""}${change.toFixed(1)}%`}
        </Text>
      </Billboard>
    </group>
  );
}

export function FloorInterior({ space }: { space: FloorSpace }) {
  const { findCharacter } = useWorld();
  const spots = useMemo(() => placeResidents(space), [space]);
  const neon = useMemo(
    () => new THREE.MeshBasicMaterial({ color: space.accent, toneMapped: false }),
    [space.accent],
  );

  const W = space.halfW * 2;
  const D = space.halfD * 2;
  const H = space.wallH;
  const open = space.id === "rooftop";
  const walls: [number, number, number, number][] = [
    [0, -space.halfD, W, 0],
    [0, space.halfD, W, 0],
    [-space.halfW, 0, D, 1],
    [space.halfW, 0, D, 1],
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color={space.floorColor} roughness={0.38} metalness={0.25} />
      </mesh>

      {/* Walls, with a strip of neon along the top and bottom */}
      {walls.map(([x, z, length, side]) => (
        <group key={`${x},${z}`} position={[x, 0, z]} rotation={[0, side ? Math.PI / 2 : 0, 0]}>
          <mesh position={[0, H / 2, 0]}>
            <boxGeometry args={[length, H, 0.22]} />
            <meshStandardMaterial color={space.wallColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.05, 0]} material={neon}>
            <boxGeometry args={[length, 0.03, 0.26]} />
          </mesh>
          <mesh position={[0, H - 0.08, 0]} material={neon}>
            <boxGeometry args={[length, 0.05, 0.26]} />
          </mesh>
        </group>
      ))}

      {open ? (
        <Stars radius={34} depth={14} count={1400} factor={2.4} fade speed={0.4} />
      ) : (
        <>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
            <planeGeometry args={[W, D]} />
            <meshBasicMaterial color="#1c1149" toneMapped={false} />
          </mesh>
          {[-0.5, 0, 0.5].map((at) => (
            <mesh key={at} rotation={[Math.PI / 2, 0, 0]} position={[0, H - 0.02, D * at * 0.62]}>
              <planeGeometry args={[W * 0.62, 0.16]} />
              <meshBasicMaterial color="#ffe3cf" toneMapped={false} />
            </mesh>
          ))}
        </>
      )}

      {space.zones.map((z) => (
        <mesh key={z.id} rotation={[-Math.PI / 2, 0, 0]} position={[z.x, 0.006, z.z]}>
          <planeGeometry args={[z.w, z.d]} />
          <meshBasicMaterial color={space.accent} transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ))}

      <Suspense fallback={null}>
        <Text
          position={[0, open ? H + 3.4 : H * 0.85, -space.halfD + 0.16]}
          fontSize={open ? 0.9 : Math.min(0.7, H * 0.17)}
          color="#ffffff"
          material-toneMapped={false}
        >
          {space.title}
        </Text>
        {space.zones.map((z) => (
          <Text
            key={z.id}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[z.x, 0.014, frontEdge(space, z) + 0.3]}
            fontSize={0.24}
            color={space.accent}
          >
            {z.name}
          </Text>
        ))}
      </Suspense>

      {space.props.map((p) =>
        p.kind === "booth" ? (
          <group key={p.id} position={[p.x, p.h / 2, p.z]} rotation={[0, p.rotY ?? 0, 0]}>
            <Booth w={p.w} h={p.h} d={p.d} neon={neon} />
          </group>
        ) : (
        <mesh key={p.id} position={[p.x, p.h / 2, p.z]} rotation={[0, p.rotY ?? 0, 0]}>
          <boxGeometry args={[p.w, p.h, p.d]} />
          {p.kind === "screen" ? (
            <meshBasicMaterial color="#0d0726" />
          ) : (
            <meshStandardMaterial color={PROP_COLOR[p.kind] ?? "#4633a6"} roughness={0.6} />
          )}
          {p.kind === "screen" ? <ScreenChart w={p.w} h={p.h} d={p.d} /> : null}
        </mesh>
        ),
      )}

      {/* Each resident walks in when their model has loaded */}
      {space.residents.map((id, i) => {
        const c = findCharacter(id);
        if (!c || !hasCastModel(id)) return null;
        return (
          <Suspense key={id} fallback={null}>
            <Resident character={c} spot={spots[i]} />
          </Suspense>
        );
      })}
    </group>
  );
}
