/**
 * The phone in its red case. One unit is a hundredth of the width inside the gold line on its back. The middle of the
 * body is the origin; seen from the back, x runs right, y runs down and z runs away, into the phone.
 */
import type { Vec2 } from "../engine/geometry.ts";
import { MeshBuilder, type Mesh, type Vertex } from "../render3d/mesh.ts";
import type { Frame, Vec3 } from "../render3d/vector.ts";
import { ornaments } from "./ornaments.ts";
import { bead, lid, round, wall, type RoundedRect } from "./outline.ts";
import { BARREL, BEZEL, COLLAR, DOME, EDGE, FLASH, FLOOR, FRONT_TRIM, GLASS_FRONT, GOLD, HOLE, IRIS, LINE, PANEL, PLATEAU, RED, RING, SENSOR, TRIM } from "./palette.ts";

/** Depth of the back of the case, of its front lip and of the glass that stands proud of it. */
const BACK = -8.3;
const LIP = 7.3;
const FRONT = 8.3;

const BODY: RoundedRect = { x: 0, y: 0, halfWidth: 50, halfHeight: 106.5, radius: 13.4 };
const SIDE = 3.6;
const ROUND = 3;

const ISLAND: RoundedRect = { x: 0, y: -73.9, halfWidth: 48, halfHeight: 30.1, radius: 12.6 };
const ISLAND_TOP = BACK - 2;

const SCREEN: RoundedRect = { x: 0, y: 0, halfWidth: 50.8, halfHeight: 107.6, radius: 14.6 };

const LENSES: readonly Vec2[] = [[-30.6, -87.3], [-30.6, -60.9], [-4.9, -74.3]];

export function buildPhone(): Mesh {
  const builder = new MeshBuilder();
  shell(builder);
  island(builder);
  for (const lens of LENSES) camera(builder, lens);
  smallParts(builder);
  buttons(builder);
  glass(builder);
  ornaments(builder, BACK);
  return builder.build();
}

function shell(builder: MeshBuilder): void {
  wall(builder, BODY, [
    [0, BACK],
    ...round([0.5, BACK], [SIDE, BACK + ROUND]),
    ...round([SIDE, LIP - ROUND], [1.2, LIP], "in"),
    [0, LIP],
  ], RED);
  lid(builder, BODY, 0, BACK, PANEL);
  bead(builder, BODY, 0, BACK, 0.5, TRIM);
}

function island(builder: MeshBuilder): void {
  wall(builder, ISLAND, [[2.6, BACK], ...round([2.4, ISLAND_TOP + 1.2], [1.2, ISLAND_TOP - 0.2], "in"), [0, ISLAND_TOP]], RED);
  bead(builder, ISLAND, 0, ISLAND_TOP, 0.6, TRIM);
  lid(builder, ISLAND, 0, ISLAND_TOP, PLATEAU);
}

/** A frame on the back at a height, its y axis pointing out of the phone. */
const upright = ([x, y]: Vec2, z: number): Frame => ({ o: [x, y, z], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] });

function camera(builder: MeshBuilder, at: Vec2): void {
  const frame = upright(at, ISLAND_TOP);
  // Barrel with a polished edge, a flat collar, a bead around the well, the iris, and the glass on top of it.
  builder.lathe(frame, [[12.5, 0], [12.5, 3.5]], BARREL, 64);
  builder.lathe(frame, [[12.5, 3.5], [12.4, 3.85], [12.1, 4.1], [11.7, 4.2], [11.4, 4.05]], EDGE, 64);
  builder.lathe(frame, [[11.4, 4.05], [9.3, 3.9]], COLLAR, 64);
  builder.lathe(frame, [[9.3, 3.9], [9.15, 4.15], [8.9, 4.2], [8.65, 4.05], [8.5, 3.5]], EDGE, 64);
  builder.lathe(frame, [[8.5, 3.5], [5.7, 3.5]], IRIS, 64);
  cap(builder, at, ISLAND_TOP - 3.5, 5.8, 12, DOME);
}

/** A shallow dome: a piece of a ball of the given curvature. */
function cap(builder: MeshBuilder, [x, y]: Vec2, z: number, radius: number, curvature: number, material: number): void {
  const [sides, rings] = [40, 8];
  const base = Math.sqrt(curvature ** 2 - radius ** 2);
  const vertex = (i: number, j: number): Vertex => {
    const angle = (i / sides) * Math.PI * 2;
    const reach = (j / rings) * radius;
    const [dx, dy] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const up = Math.sqrt(curvature ** 2 - reach ** 2);
    return { p: [x + dx, y + dy, z - (up - base)], n: [dx / curvature, dy / curvature, -up / curvature], uv: [dx / radius, dy / radius] };
  };
  for (let i = 0; i < sides; i++) for (let j = 0; j < rings; j++)
    builder.quad(vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1), material);
}

function smallParts(builder: MeshBuilder): void {
  const x = 33.1;
  builder.lathe(upright([x, -88.7], ISLAND_TOP), [[5.3, 0], [5.2, 0.4], [4.9, 0.5]], RING, 40);
  cap(builder, [x, -88.7], ISLAND_TOP - 0.5, 4.9, 40, FLASH);
  cap(builder, [x, -74.2], ISLAND_TOP - 0.05, 1.2, 20, HOLE);
  builder.lathe(upright([x, -60.1], ISLAND_TOP), [[5.6, 0], [5.5, 0.3], [5.2, 0.4]], BARREL, 40);
  cap(builder, [x, -60.1], ISLAND_TOP - 0.4, 5.2, 60, SENSOR);
}

/** Half the width of a button. */
const THICK = 2.3;

function buttons(builder: MeshBuilder): void {
  const middle = 0.4;
  for (const [top, bottom] of [[-33.4, -8.7], [19.8, 44.2]]) {
    // A flat pill on the left side, 4.6 units wide, with rounded edges.
    const out = (reach: number, dy: number, dz: number): Vec3 => [-SIDE - 50 - reach, (top + bottom) / 2 + dy, middle + dz];
    const half = (bottom - top) / 2 - THICK;
    const edge = (grow: number): Vec2[] => [-1, 1].flatMap((end) => Array.from({ length: 9 }, (_, i): Vec2 => {
      const angle = ((end < 0 ? 180 : 0) + (i / 8) * 180) * (Math.PI / 180);
      return [end * half + Math.sin(angle) * (THICK + grow), Math.cos(angle) * (THICK + grow)];
    }));
    const levels = [[0, 0, -0.2], [0, 0, 0.7], [-0.25, 0.7, 1.05], [-0.7, 1, 1.2]] as const;
    const rings = levels.map(([grow, , reach]) => edge(grow).map(([dy, dz]) => out(reach, dy, dz)));
    const slopes = levels.map(([, tilt]) => tilt);
    const outward = edge(0).map(([dy, dz]): Vec2 => {
      const y = dy - Math.sign(dy) * half * (Math.abs(dy) >= half ? 1 : 0);
      const length = Math.hypot(y, dz) || 1;
      return [y / length, dz / length];
    });
    const vertex = (level: number, k: number): Vertex => {
      const i = k % outward.length;
      const tilt = slopes[level];
      const flat = Math.sqrt(1 - tilt * tilt);
      return { p: rings[level][i], n: [-tilt, outward[i][0] * flat, outward[i][1] * flat] };
    };
    for (let level = 0; level < levels.length - 1; level++) for (let k = 0; k < outward.length; k++)
      builder.quad(vertex(level, k), vertex(level, k + 1), vertex(level + 1, k + 1), vertex(level + 1, k), GOLD);
    builder.polygon(rings[levels.length - 1], GOLD);
  }
}

function glass(builder: MeshBuilder): void {
  lid(builder, BODY, 1.2, LIP - 0.3, FLOOR);
  bead(builder, BODY, 2.2, LIP - 0.5, 0.45, FRONT_TRIM);
  wall(builder, SCREEN, [[-0.4, LIP - 1], [0, FRONT - 0.4], [-0.5, FRONT]], BEZEL);
  lid(builder, SCREEN, -0.6, FRONT, BEZEL);
  lid(builder, SCREEN, -2.2, FRONT + 0.01, LINE);
  lid(builder, SCREEN, -3.2, FRONT + 0.02, GLASS_FRONT);
}
