import type { Vec3 } from "./vector.ts";

/** A pinhole camera. `focal` is in units of the picture's width. */
export interface Camera {
  readonly eye: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly forward: Vec3;
  readonly focal: number;
}
