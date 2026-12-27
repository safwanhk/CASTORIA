"use client";

import { FloorRail } from "@/components/building/FloorRail";
import { PageHeader } from "@/components/shell/PageHeader";
import type { FloorDef } from "@/data/floors";
import { getFloorSpace } from "@/data/floorSpaces";

export function FloorHero({ floor }: { floor: FloorDef }) {
  return (
    <PageHeader
      title={floor.name}
      blurb={floor.blurb}
      cast={getFloorSpace(floor.id)?.residents.slice(0, 3)}
    >
      <FloorRail />
    </PageHeader>
  );
}
