/** The gold on the back: a ribbon bent into a Christmas tree, its star, and the snow around it. */
import type { Vec2 } from "../engine/geometry.ts";
import { through, type MeshBuilder, type Vertex } from "../render3d/mesh.ts";
import type { Frame, Vec3 } from "../render3d/vector.ts";
import { FROST, GOLD, PEARL, RIBBON, STAR } from "./palette.ts";

/** Places are measured from the middle of the star's row; the body's middle lies this far below. */
const DOWN = -13.7;

/** The ribbon from the tip down: where its middle runs, and half its width there. Every stroke starts broad and ends thin. */
const RIBBON_PATH: readonly Vec3[] = [
  [0.1, 1, 0.85], [-2.9, 2.3, 0.8], [-5.6, 4.3, 1.05], [-2.4, 7, 1.35], [3.4, 9.3, 1.05], [7.6, 11.5, 0.55],
  [9.1, 13.8, 1.15], [5.4, 16.9, 1.55], [-1.4, 19.7, 1.4], [-7.9, 22.3, 0.9],
  [-11.8, 25.7, 1.2], [-7.4, 28.6, 1.75], [-0.1, 30.4, 1.67], [8.2, 32.1, 1.17], [12.5, 33.2, 0.8],
  [15.5, 34.7, 1.3], [12.6, 35.7, 1.8], [8.3, 36.4, 2], [-1.1, 37.4, 1.82], [-11.1, 38.6, 1.25], [-15.9, 39.4, 0.85],
  [-18.3, 40.9, 1.4], [-14.5, 42.1, 1.95], [-7.6, 43.1, 2.2], [2.2, 44.6, 1.95], [11.1, 45.9, 1.5], [18.7, 47.6, 0.8],
  [22, 49.6, 1.4], [18.9, 51.5, 2.15], [13.7, 52.9, 2.37], [-0.1, 55.5, 2.22], [-13.9, 57.9, 1.5], [-21.7, 59.8, 0.95],
  [-25, 61.9, 1.5], [-21.2, 63.6, 2.35], [-16.4, 64.6, 2.57], [0, 66.7, 2.42], [13.8, 68.3, 1.95], [24.6, 69.8, 1.15],
  [28.4, 71.4, 1.5], [24.4, 72, 2.3], [16.4, 72.7, 2.7], [-0.1, 73.6, 2.62], [-16.6, 74.7, 1.85], [-28.1, 75.7, 1.05],
  [-31.3, 77.6, 1.6], [-27.9, 78.1, 2.3], [-22, 78.9, 2.6], [-11, 80, 2.65], [0.2, 80.8, 2.65],
];

/** Flat sides around the ribbon. */
const FACETS = 20;

/** Six-armed flakes: middle and length of an arm. */
const FLAKES: ReadonlyArray<readonly [number, number, number]> = [
  [32.9, -9.5, 6.75], [-28.65, 6.65, 6.2], [38.35, 40.65, 5.9], [-37, 55.6, 5.4], [35.7, 88.2, 6.2], [-24.65, 101.85, 7.2],
];

/** Four-pointed sparkles: middle and length of a point. */
const SPARKLES: ReadonlyArray<readonly [number, number, number]> = [
  [-14.98, -15.2, 2.75], [-36.9, -12.5, 2.05], [17.8, 6.6, 2], [30.1, 22.9, 3.2], [-26, 32.3, 2.3], [37, 66.3, 2.1], [-37.05, 82.6, 2.4],
  [0, 88.1, 2.35], [16.4, 99, 3.6], [38.4, 105.6, 1.8],
];

/** Round dots: middle and radius. */
const DOTS: ReadonlyArray<readonly [number, number, number]> = [
  [9.9, -20.4, 0.36], [38.9, -17.3, 0.48], [-23.65, -16, 0.52], [-30.6, -15.4, 0.48], [-7.3, -10.2, 0.4], [-41.5, -9.2, 0.6], [-24.3, -8.4, 0.4],
  [28.3, -1.6, 0.55], [13.8, 15.75, 0.45], [-27.8, 17.1, 0.62], [-37.1, 17.6, 0.58], [39.2, 18.6, 0.3], [31.9, 28.4, 0.33], [26.6, 30.7, 0.6],
  [-23.1, 31.7, 0.48], [38.2, 32.5, 0.38], [-30.2, 33.35, 0.62], [31.1, 34.6, 0.52], [-29.9, 38.3, 0.54], [-33, 41.7, 0.28], [33.2, 40.1, 0.4],
  [-24.9, 50.9, 0.44], [40.85, 53.7, 0.4], [-30.4, 59.9, 0.52], [-37.2, 57.6, 0.4], [13, 86.6, 0.28], [5.6, 87.8, 0.55], [-14, 90.8, 0.54], [20.1, 94, 0.52],
  [35.6, 94.2, 0.4], [-40.6, 94.75, 0.5], [-4.4, 96.2, 0.42], [-15.2, 98.8, 0.45], [-12.55, 101.5, 0.48], [38.4, 103.1, 0.5], [25.5, 105.5, 0.3],
  [3.5, 103.3, 0.24], [6.4, 109.4, 0.34], [29.4, 110.5, 0.46], [39.3, 111, 0.55],
];

export function ornaments(builder: MeshBuilder, floor: number): void {
  ribbon(builder, floor);
  star(builder, [0, -6.8 + DOWN], 7.6, 3, 5, 1.9, floor, STAR);
  for (const [x, y, size] of SPARKLES) star(builder, [x, y + DOWN], size, size * 0.3, 4, size * 0.3, floor, STAR);
  for (const [x, y, size] of FLAKES) flake(builder, [x, y + DOWN], size, floor);
  for (const [x, y, r] of DOTS) builder.ball({ o: [x, y + DOWN, floor], x: [r, 0, 0], y: [0, r, 0], z: [0, 0, r * 0.8] }, PEARL, 10, 6);
}

/** A round bar with fine facets, half sunk into the back. */
function ribbon(builder: MeshBuilder, floor: number): void {
  const path = through(RIBBON_PATH, 8);
  const stations = path.map(([x, y, half], i): Frame => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [tx, ty] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const high = half * 0.8;
    return { o: [x, y + DOWN, floor], x: [-ty * half, tx * half, 0], y: [0, 0, -high], z: [tx, ty, 0] };
  });
  builder.sweep(stations, Array.from({ length: FACETS }, (_, i): Vec2 => {
    const angle = ((i + 0.5) / FACETS) * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)];
  }), RIBBON);
}

/** A star cut from a solid: every point falls off to both sides from a ridge. */
function star(builder: MeshBuilder, [x, y]: Vec2, outer: number, inner: number, points: number, height: number, floor: number, material: number): void {
  const corner = (k: number): Vec3 => {
    const angle = (k / (points * 2)) * Math.PI * 2;
    const reach = k % 2 ? inner : outer;
    return [x + Math.sin(angle) * reach, y - Math.cos(angle) * reach, floor - 0.1];
  };
  const top: Vec3 = [x, y, floor - height];
  for (let k = 0; k < points * 2; k++) builder.polygon([top, corner(k), corner(k + 1)], material);
}

/** Six arms with a fork on each, drawn in thin wire, and a gold bead in the middle. */
function flake(builder: MeshBuilder, [x, y]: Vec2, size: number, floor: number): void {
  const wire = 0.17;
  const z = floor - 0.12;
  const line = (a: Vec2, b: Vec2): void => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(dx, dy);
    const [ox, oy] = [(-dy / length) * wire, (dx / length) * wire];
    const n: Vec3 = [0, 0, -1];
    const at = ([px, py]: Vec2, side: number): Vertex => ({ p: [px + ox * side, py + oy * side, z], n });
    builder.quad(at(a, -1), at(b, -1), at(b, 1), at(a, 1), FROST);
  };
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2;
    const at = (reach: number, turn = 0, from: Vec2 = [x, y]): Vec2 => [from[0] + Math.sin(angle + turn) * reach, from[1] - Math.cos(angle + turn) * reach];
    line([x, y], at(size));
    const fork = at(size * 0.57);
    for (const side of [-1, 1]) line(fork, at(size * 0.37, side * 0.74, fork));
  }
  builder.ball({ o: [x, y, floor], x: [0.5, 0, 0], y: [0, 0.5, 0], z: [0, 0, 0.45] }, GOLD, 12, 8);
}
