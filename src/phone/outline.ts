/** Rounded rectangles with depth: the case, the camera plateau and the glass are all stacks of them. */
import type { Vec2 } from "../engine/geometry.ts";
import type { MeshBuilder, Vertex } from "../render3d/mesh.ts";
import type { Vec3 } from "../render3d/vector.ts";

export interface RoundedRect {
  readonly x: number;
  readonly y: number;
  /** Half the width and half the height. */
  readonly halfWidth: number;
  readonly halfHeight: number;
  readonly radius: number;
}

interface Spot {
  readonly at: Vec2;
  readonly out: Vec2;
}

const STEPS = 14;

/** Points around the edge with the direction that leads outward, `grow` further out than the rectangle itself. */
function edgeOf({ x, y, halfWidth, halfHeight, radius }: RoundedRect, grow = 0): Spot[] {
  const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const;
  return corners.flatMap(([sx, sy, from]) =>
    Array.from({ length: STEPS + 1 }, (_, i): Spot => {
      const angle = ((from + (90 * i) / STEPS) * Math.PI) / 180;
      const out: Vec2 = [Math.cos(angle), Math.sin(angle)];
      const reach = radius + grow;
      return { at: [x + sx * (halfWidth - radius) + out[0] * reach, y + sy * (halfHeight - radius) + out[1] * reach], out };
    }));
}

/**
 * A wall that follows the edge. The profile is a row of [how far out, depth] points; edges that meet at less than
 * 45 degrees share their normal, so a few points make a smooth round.
 */
export function wall(builder: MeshBuilder, rect: RoundedRect, profile: readonly Vec2[], material: number): void {
  const slopes = profile.slice(1).map(([d, z], i): Vec2 => {
    const [d0, z0] = profile[i];
    const length = Math.hypot(d - d0, z - z0) || 1;
    return [-(z - z0) / length, (d - d0) / length];
  });
  const slopeAt = (i: number, e: number): Vec2 => {
    const [own, other] = [slopes[e], slopes[i === e ? e - 1 : e + 1]];
    return other && other[0] * own[0] + other[1] * own[1] > 0.7 ? [own[0] + other[0], own[1] + other[1]] : own;
  };
  const rings = profile.map(([grow]) => edgeOf(rect, grow));
  const count = rings[0].length;
  const vertex = (i: number, e: number, k: number): Vertex => {
    const { at, out } = rings[i][k % count];
    const [side, depth] = slopeAt(i, e);
    const length = Math.hypot(side, depth);
    return { p: [at[0], at[1], profile[i][1]], n: [(out[0] * side) / length, (out[1] * side) / length, depth / length] };
  };
  for (let e = 0; e < slopes.length; e++) for (let k = 0; k < count; k++)
    builder.quad(vertex(e, e, k), vertex(e, e, k + 1), vertex(e + 1, e, k + 1), vertex(e + 1, e, k), material);
}

/** The flat face inside the edge at a depth. */
export function lid(builder: MeshBuilder, rect: RoundedRect, grow: number, z: number, material: number): void {
  const n: Vec3 = [0, 0, 1];
  const middle: Vertex = { p: [rect.x, rect.y, z], n };
  const edge = edgeOf(rect, grow).map(({ at }): Vertex => ({ p: [at[0], at[1], z], n }));
  edge.forEach((spot, i) => builder.triangle(middle, spot, edge[(i + 1) % edge.length], material));
}

/** A thin round bead laid along the edge. */
export function bead(builder: MeshBuilder, rect: RoundedRect, grow: number, z: number, radius: number, material: number): void {
  const ring = Array.from({ length: 9 }, (_, i): Vec2 => {
    const angle = (i / 8) * Math.PI * 2;
    return [grow + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
  });
  wall(builder, rect, ring, material);
}

/** A quarter round between two profile points that lead at right angles into each other. */
export function round([d0, z0]: Vec2, [d1, z1]: Vec2, bulge: "out" | "in" = "out", steps = 7): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const angle = (i / steps) * (Math.PI / 2);
    const [s, c] = [Math.sin(angle), 1 - Math.cos(angle)];
    return bulge === "out" ? [d0 + (d1 - d0) * s, z0 + (z1 - z0) * c] : [d0 + (d1 - d0) * c, z0 + (z1 - z0) * s];
  });
}
