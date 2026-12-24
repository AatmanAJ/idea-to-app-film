import type { Vec3 } from "../engine/geometry.ts";

export type { Vec3 };

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
export function unit(a: Vec3): Vec3 {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** An origin and three axes. The axes may be scaled; everything built in a frame scales with them. */
export interface Frame {
  readonly o: Vec3;
  readonly x: Vec3;
  readonly y: Vec3;
  readonly z: Vec3;
}

/** Where a direction given in the frame's own axes points in the world. */
export const turnBy = (f: Frame, [x, y, z]: Vec3): Vec3 => [
  f.x[0] * x + f.y[0] * y + f.z[0] * z,
  f.x[1] * x + f.y[1] * y + f.z[1] * z,
  f.x[2] * x + f.y[2] * y + f.z[2] * z,
];

/** Where a point given in the frame's own units lies in the world. */
export const place = (f: Frame, p: Vec3): Vec3 => {
  const [x, y, z] = turnBy(f, p);
  return [f.o[0] + x, f.o[1] + y, f.o[2] + z];
};
