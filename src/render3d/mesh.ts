/**
 * Triangles, and the handful of shapes the film is built from. A mesh is a flat list: every triangle carries its own
 * three corners, normals and surface coordinates, and the number of the material it is made of.
 */
import type { Vec2 } from "../engine/geometry.ts";
import { cross, dot, length, place, sub, turnBy, unit, type Frame, type Vec3 } from "./vector.ts";

export interface Mesh {
  readonly count: number;
  /** Nine numbers a triangle. */
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  /** Six numbers a triangle: distance along and across the surface, in world units unless a shape says otherwise. */
  readonly coords: Float32Array;
  readonly materials: Uint16Array;
}

export interface Vertex {
  readonly p: Vec3;
  readonly n: Vec3;
  readonly uv?: Vec2;
}

export class MeshBuilder {
  readonly #positions: number[] = [];
  readonly #normals: number[] = [];
  readonly #coords: number[] = [];
  readonly #materials: number[] = [];

  build(): Mesh {
    return {
      count: this.#materials.length,
      positions: Float32Array.from(this.#positions),
      normals: Float32Array.from(this.#normals),
      coords: Float32Array.from(this.#coords),
      materials: Uint16Array.from(this.#materials),
    };
  }

  triangle(a: Vertex, b: Vertex, c: Vertex, material: number): void {
    for (const v of [a, b, c]) {
      this.#positions.push(...v.p);
      this.#normals.push(...v.n);
      this.#coords.push(...(v.uv ?? [0, 0]));
    }
    this.#materials.push(material);
  }

  quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex, material: number): void {
    this.triangle(a, b, c, material);
    this.triangle(a, c, d, material);
  }

  /** A flat convex face through any number of corners. */
  polygon(points: readonly Vec3[], material: number): void {
    const n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    for (let i = 2; i < points.length; i++)
      this.triangle({ p: points[0], n }, { p: points[i - 1], n }, { p: points[i], n }, material);
  }

  /**
   * A closed profile carried along a row of frames, x to the right, y up and z along, with a flat face at both ends.
   * Coordinates are distance along and distance around.
   */
  sweep(stations: readonly Frame[], profile: readonly Vec2[], material: number): void {
    const edges = profile.map(([x, y], i) => {
      const [nextX, nextY] = profile[(i + 1) % profile.length];
      const length = Math.hypot(nextX - x, nextY - y);
      return { from: [x, y], to: [nextX, nextY], length, normal: [-(nextY - y) / length, (nextX - x) / length] };
    });
    let along = 0;
    for (let s = 1; s < stations.length; s++) {
      const [near, far] = [stations[s - 1], stations[s]];
      const next = along + length(sub(far.o, near.o));
      let around = 0;
      for (const { from, to, length, normal } of edges) {
        const vertex = (station: Frame, [x, y]: readonly number[], u: number, v: number): Vertex =>
          ({ p: place(station, [x, y, 0]), n: unit(turnBy(station, [normal[0], normal[1], 0])), uv: [u, v] });
        const beyond = around + length;
        this.quad(vertex(near, from, along, around), vertex(far, from, next, around), vertex(far, to, next, beyond), vertex(near, to, along, beyond), material);
        around = beyond;
      }
      along = next;
    }
    for (const end of [stations[0], stations[stations.length - 1]]) this.polygon(profile.map(([x, y]) => place(end, [x, y, 0])), material);
  }

  /** A profile of [radius, height] points turned about the frame's y axis. Points closer than a corner share their normal. */
  lathe(frame: Frame, profile: readonly Vec2[], material: number | ((edge: number) => number), sides = 24): void {
    const slopes = profile.slice(1).map(([r, y], i): Vec2 => {
      const [r0, y0] = profile[i];
      const l = Math.hypot(r - r0, y - y0) || 1;
      return [(y - y0) / l, -(r - r0) / l];
    });
    const smooth = (i: number, e: number): Vec2 => {
      const other = slopes[i === e ? e - 1 : e + 1];
      const own = slopes[e];
      return other && other[0] * own[0] + other[1] * own[1] > 0.6 ? [own[0] + other[0], own[1] + other[1]] : own;
    };
    for (let s = 0; s < sides; s++) {
      const vertex = (step: number, i: number, e: number): Vertex => {
        const a = (step / sides) * Math.PI * 2;
        const [r, y] = profile[i];
        const [nr, ny] = smooth(i, e);
        return {
          p: place(frame, [r * Math.cos(a), y, r * Math.sin(a)]),
          n: unit(turnBy(frame, [nr * Math.cos(a), ny, nr * Math.sin(a)])),
          uv: [step / sides, i / (profile.length - 1)],
        };
      };
      for (let e = 0; e < slopes.length; e++)
        this.quad(vertex(s, e, e), vertex(s + 1, e, e), vertex(s + 1, e + 1, e), vertex(s, e + 1, e), typeof material === "number" ? material : material(e));
    }
  }

  /** An ellipsoid that fills the frame's unit ball. Coordinates are the turn about y and the height, both 0..1. */
  ball(frame: Frame, material: number, sides = 24, rings = 14): void {
    const at = (i: number, j: number): Vertex => {
      const [a, b] = [(i / sides) * Math.PI * 2, (j / rings - 0.5) * Math.PI];
      const p: Vec3 = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
      const [lx, ly, lz] = [dot(frame.x, frame.x), dot(frame.y, frame.y), dot(frame.z, frame.z)];
      return { p: place(frame, p), n: unit(turnBy(frame, [p[0] / lx, p[1] / ly, p[2] / lz])), uv: [i / sides, j / rings] };
    };
    for (let i = 0; i < sides; i++) for (let j = 0; j < rings; j++)
      this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), material);
  }
}

/** Points on a smooth curve through `points` (Catmull-Rom), `steps` to a span. */
export function through(points: readonly Vec3[], steps: number): Vec3[] {
  const at = (i: number): Vec3 => points[Math.min(points.length - 1, Math.max(0, i))];
  const out: Vec3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const w = [-t + 2 * t * t - t ** 3, 2 - 5 * t * t + 3 * t ** 3, t + 4 * t * t - 3 * t ** 3, -t * t + t ** 3];
      out.push([0, 1, 2].map((k) => (a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3]) / 2) as unknown as Vec3);
    }
  }
  return [...out, points[points.length - 1]];
}
