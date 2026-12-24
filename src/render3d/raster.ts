/**
 * Finds what is visible. For every sample of the picture it keeps the nearest triangle and one over its depth;
 * no colour is computed here. Triangles are set up in homogeneous coordinates (Olano and Greer), so one that
 * passes behind the lens needs no clipping: its edge functions simply stay valid where it is in front.
 */
import type { Camera } from "./camera.ts";
import type { Mesh } from "./mesh.ts";

const NEAR = 0.05;

/** Three edge functions a triangle: `a x + b y + c` is a corner's weight over depth at picture position (x, y). */
const EDGES = 9;

export class Visibility {
  readonly width: number;
  readonly height: number;
  /** Samples along one side of a pixel. */
  readonly samples: number;
  readonly columns: number;
  readonly rows: number;
  /** One over depth, 0 where there is nothing. */
  readonly nearness: Float32Array;
  /** Triangle number, counted over all meshes in order, or -1. */
  readonly triangle: Int32Array;
  /** The edge functions of every triangle of the last picture, in sample units. */
  edges = new Float64Array(0);

  constructor(width: number, height: number, samples: number) {
    this.width = width;
    this.height = height;
    this.samples = samples;
    this.columns = width * samples;
    this.rows = height * samples;
    this.nearness = new Float32Array(this.columns * this.rows);
    this.triangle = new Int32Array(this.columns * this.rows);
  }

  draw(camera: Camera, meshes: readonly Mesh[]): void {
    const { columns, rows, nearness, triangle } = this;
    nearness.fill(0);
    triangle.fill(-1);
    const total = meshes.reduce((sum, mesh) => sum + mesh.count, 0);
    if (this.edges.length < total * EDGES) this.edges = new Float64Array(total * EDGES);
    const { edges } = this;

    const focal = camera.focal * columns;
    const [ex, ey, ez] = camera.eye;
    const [rx, ry, rz] = camera.right;
    const [ux, uy, uz] = camera.up;
    const [fx, fy, fz] = camera.forward;
    const [mx, my] = [columns / 2, rows / 2];
    // Homogeneous picture position of each corner.
    const px = [0, 0, 0];
    const py = [0, 0, 0];
    const pw = [0, 0, 0];

    let id = 0;
    for (const mesh of meshes) {
      const p = mesh.positions;
      for (let t = 0, i = 0; t < mesh.count; t++, id++) {
        for (let k = 0; k < 3; k++, i += 3) {
          const dx = p[i] - ex, dy = p[i + 1] - ey, dz = p[i + 2] - ez;
          const w = dx * fx + dy * fy + dz * fz;
          px[k] = focal * (dx * rx + dy * ry + dz * rz) + mx * w;
          py[k] = -focal * (dx * ux + dy * uy + dz * uz) + my * w;
          pw[k] = w;
        }
        if (pw[0] < NEAR && pw[1] < NEAR && pw[2] < NEAR) continue;

        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let k = 0; k < 3; k++) {
          const n = (k + 1) % 3;
          if (pw[k] >= NEAR) {
            const x = px[k] / pw[k], y = py[k] / pw[k];
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
          if (pw[k] >= NEAR !== pw[n] >= NEAR) {
            const s = (NEAR - pw[k]) / (pw[n] - pw[k]);
            const x = (px[k] + (px[n] - px[k]) * s) / NEAR, y = (py[k] + (py[n] - py[k]) * s) / NEAR;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
        const left = Math.max(0, Math.ceil(x0 - 0.5)), right = Math.min(columns - 1, Math.floor(x1 - 0.5));
        const top = Math.max(0, Math.ceil(y0 - 0.5)), bottom = Math.min(rows - 1, Math.floor(y1 - 0.5));
        if (left > right || top > bottom) continue;

        // The inverse of the corner matrix holds the edge functions in its columns.
        const c0 = py[1] * pw[2] - pw[1] * py[2], c1 = py[2] * pw[0] - pw[2] * py[0], c2 = py[0] * pw[1] - pw[0] * py[1];
        const det = px[0] * c0 + px[1] * c1 + px[2] * c2;
        if (det === 0) continue;
        const d = 1 / det;
        const a0 = c0 * d, a1 = c1 * d, a2 = c2 * d;
        const b0 = (pw[1] * px[2] - px[1] * pw[2]) * d, b1 = (pw[2] * px[0] - px[2] * pw[0]) * d, b2 = (pw[0] * px[1] - px[0] * pw[1]) * d;
        const e0 = (px[1] * py[2] - py[1] * px[2]) * d, e1 = (px[2] * py[0] - py[2] * px[0]) * d, e2 = (px[0] * py[1] - py[0] * px[1]) * d;
        edges.set([a0, b0, e0, a1, b1, e1, a2, b2, e2], id * EDGES);
        const a = a0 + a1 + a2, b = b0 + b1 + b2, c = e0 + e1 + e2;

        for (let y = top; y <= bottom; y++) {
          const sy = y + 0.5;
          const r0 = b0 * sy + e0, r1 = b1 * sy + e1, r2 = b2 * sy + e2;
          // Where the row enters and leaves the triangle.
          let from = left, to = right;
          for (let k = 0; k < 3; k++) {
            const slope = k === 0 ? a0 : k === 1 ? a1 : a2;
            const rest = k === 0 ? r0 : k === 1 ? r1 : r2;
            if (slope > 0) {
              const x = Math.ceil(-rest / slope - 0.5);
              if (x > from) from = x;
            } else if (slope < 0) {
              const x = Math.floor(-rest / slope - 0.5);
              if (x < to) to = x;
            } else if (rest < 0) to = -1;
          }
          let near = a * (from + 0.5) + b * sy + c;
          for (let o = y * columns + from, x = from; x <= to; x++, o++, near += a) {
            if (near > nearness[o] && near < 1 / NEAR) {
              nearness[o] = near;
              triangle[o] = id;
            }
          }
        }
      }
    }
  }
}
