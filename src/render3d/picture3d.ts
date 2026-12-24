/**
 * Turns meshes into a picture with a transparent background: visibility first, then light, once for every triangle in
 * every pixel. All light comes from the surroundings, so there are no lamps to set up and no shadows to trace.
 */
import type { Camera } from "./camera.ts";
import type { Mesh } from "./mesh.ts";
import { Visibility } from "./raster.ts";
import type { Material, Surface } from "./surface.ts";
import { place, turnBy, type Frame, type Vec3 } from "./vector.ts";

/** A mesh and where it stands. */
export interface Body {
  readonly mesh: Mesh;
  readonly frame: Frame;
}

export interface Room {
  /** Light that a matt surface with this normal gathers. */
  readonly ambient: (x: number, y: number, z: number, out: Float64Array) => void;
  /** What a mirror would show in a direction; `blur` is the roughness of the surface that asks. */
  readonly surroundings: (x: number, y: number, z: number, blur: number, out: Float64Array) => void;
  /** How dark corners get, and how far apart two surfaces may be to darken each other. */
  readonly occlusion: { readonly strength: number; readonly reach: number };
}

export class Picture3d {
  readonly width: number;
  readonly height: number;
  readonly #seen: Visibility;

  constructor(width: number, height: number, samples = 2) {
    this.width = width;
    this.height = height;
    this.#seen = new Visibility(width, height, samples);
  }

  /** Paints the bodies into straight-alpha pixels. */
  render(camera: Camera, bodies: readonly Body[], materials: readonly Material[], room: Room): Uint8ClampedArray {
    const { width, height } = this;
    const posed = bodies.map(({ mesh, frame }) => pose(mesh, frame));
    this.#seen.draw(camera, posed);
    const { samples, columns, triangle } = this.#seen;
    const shade = shader(camera, bodies, posed, materials, room, this.#seen);
    const pixels = new Uint8ClampedArray(width * height * 4);
    const ids = new Int32Array(samples * samples);
    const colour = new Float64Array(3);
    for (let y = 0, out = 0; y < height; y++) for (let x = 0; x < width; x++, out += 4) {
      const first = (y * columns + x) * samples;
      for (let j = 0, k = 0; j < samples; j++) for (let i = 0; i < samples; i++, k++) ids[k] = triangle[first + j * columns + i];
      let r = 0, g = 0, b = 0, covered = 0;
      for (let k = 0; k < ids.length; k++) {
        const id = ids[k];
        if (id < 0) continue;
        let count = 0, sx = 0, sy = 0;
        for (let n = k; n < ids.length; n++) if (ids[n] === id) {
          ids[n] = DONE;
          count++;
          sx += n % samples;
          sy += Math.floor(n / samples);
        }
        shade(id, x * samples + sx / count + 0.5, y * samples + sy / count + 0.5, colour);
        r += encode(colour[0]) * count;
        g += encode(colour[1]) * count;
        b += encode(colour[2]) * count;
        covered += count;
      }
      if (!covered) continue;
      pixels[out] = (255 * r) / covered;
      pixels[out + 1] = (255 * g) / covered;
      pixels[out + 2] = (255 * b) / covered;
      pixels[out + 3] = (255 * covered) / ids.length;
    }
    return pixels;
  }
}

const DONE = -2;

const encode = (v: number): number => (v <= 0.0031308 ? v * 12.92 : Math.min(1, 1.055 * v ** (1 / 2.4) - 0.055));

function pose(mesh: Mesh, frame: Frame): Mesh {
  const positions = new Float32Array(mesh.positions.length);
  const { positions: p } = mesh;
  const { o, x: ax, y: ay, z: az } = frame;
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++)
    positions[i + k] = o[k] + ax[k] * p[i] + ay[k] * p[i + 1] + az[k] * p[i + 2];
  return { ...mesh, positions };
}

/** Writes the light a triangle sends to the camera from a place in the picture. */
type Shade = (id: number, sx: number, sy: number, out: Float64Array) => void;

function shader(camera: Camera, bodies: readonly Body[], posed: readonly Mesh[], materials: readonly Material[], room: Room, seen: Visibility): Shade {
  const starts: number[] = [];
  posed.reduce((start, mesh) => (starts.push(start), start + mesh.count), 0);
  const { edges, columns, rows, nearness } = seen;
  const s: Surface = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, u: 0, v: 0, r: 0, g: 0, b: 0, roughness: 1, gloss: 0.04, metal: 0, matt: 1, glow: 0 };
  const [around, mirror] = [new Float64Array(3), new Float64Array(3)];
  const { reach, strength } = room.occlusion;
  const lens = camera.focal * columns;

  return (id, sx, sy, out) => {
    let m = starts.length - 1;
    while (starts[m] > id) m--;
    const { mesh, frame } = bodies[m];
    const t = id - starts[m];
    const e = id * 9;
    let w0 = edges[e] * sx + edges[e + 1] * sy + edges[e + 2];
    let w1 = edges[e + 3] * sx + edges[e + 4] * sy + edges[e + 5];
    let w2 = edges[e + 6] * sx + edges[e + 7] * sy + edges[e + 8];
    const near = w0 + w1 + w2;
    w0 /= near;
    w1 /= near;
    w2 /= near;
    const { positions: p, normals: n, coords } = mesh;
    const i = t * 9;
    const at = (a: Float32Array, k: number): number => a[i + k] * w0 + a[i + 3 + k] * w1 + a[i + 6 + k] * w2;
    [s.x, s.y, s.z] = [at(p, 0), at(p, 1), at(p, 2)];
    const [px, py, pz] = place(frame, [s.x, s.y, s.z]);
    let [nx, ny, nz] = turnBy(frame, [at(n, 0), at(n, 1), at(n, 2)]);
    const j = t * 6;
    s.u = coords[j] * w0 + coords[j + 2] * w1 + coords[j + 4] * w2;
    s.v = coords[j + 1] * w0 + coords[j + 3] * w1 + coords[j + 5] * w2;

    let vx = camera.eye[0] - px, vy = camera.eye[1] - py, vz = camera.eye[2] - pz;
    const distance = Math.hypot(vx, vy, vz);
    vx /= distance;
    vy /= distance;
    vz /= distance;
    let l = Math.hypot(nx, ny, nz) || 1;
    if (nx * vx + ny * vy + nz * vz < 0) l = -l;
    [s.nx, s.ny, s.nz] = [(nx /= l), (ny /= l), (nz /= l)];
    materials[mesh.materials[t]](s);

    const shut = strength * closed([px, py, pz], [nx, ny, nz], sx, sy, near);
    const open = 1 - Math.min(1, shut);
    room.ambient(nx, ny, nz, around);
    const facing = Math.max(0.02, nx * vx + ny * vy + nz * vz);
    room.surroundings(nx * 2 * facing - vx, ny * 2 * facing - vy, nz * 2 * facing - vz, s.roughness, mirror);
    const edge = (1 - facing) ** 5 * (1 - s.roughness) ** 3;
    const colours = [s.r, s.g, s.b];
    for (let c = 0; c < 3; c++) {
      const straight = s.metal ? colours[c] : s.gloss;
      out[c] = colours[c] * (s.glow + around[c] * s.matt * open) + mirror[c] * (straight + (s.metal ? 0 : 1 - straight) * edge) * open;
    }
    // What is too bright for its own colour burns out towards white.
    const spill = SPILL * (Math.max(0, out[0] - 1) + Math.max(0, out[1] - 1) + Math.max(0, out[2] - 1));
    for (let c = 0; c < 3; c++) out[c] += spill;
  };

  /** Looks around a spot on the screen for surfaces that rise above it: 0 in the open, 1 in a deep corner. */
  function closed([x, y, z]: Vec3, [nx, ny, nz]: Vec3, sx: number, sy: number, near: number): number {
    const radius = Math.min(rows * 0.1, reach * lens * near);
    if (strength <= 0 || radius < 1.5) return 0;
    const { eye, right, up, forward } = camera;
    // The pattern turns from sample to sample, so that it shows as fine grain and not as rings.
    const spin = (((Math.floor(sx) * 0.7548776662 + Math.floor(sy) * 0.569840291) % 1) + 1) % 1;
    let shut = 0;
    for (let k = 0; k < TAPS; k++) {
      const a = k * 2.399963 + spin * 6.283185, r = ((k + 0.7) / TAPS) * radius;
      const qx = Math.floor(sx + Math.cos(a) * r), qy = Math.floor(sy + Math.sin(a) * r);
      if (qx < 0 || qy < 0 || qx >= columns || qy >= rows) continue;
      const nearest = nearness[qy * columns + qx];
      if (nearest <= 0) continue;
      const depth = 1 / nearest;
      const cx = ((qx + 0.5 - columns / 2) / lens) * depth, cy = (-(qy + 0.5 - rows / 2) / lens) * depth;
      const dx = eye[0] + right[0] * cx + up[0] * cy + forward[0] * depth - x;
      const dy = eye[1] + right[1] * cx + up[1] * cy + forward[1] * depth - y;
      const dz = eye[2] + right[2] * cx + up[2] * cy + forward[2] * depth - z;
      const d = Math.hypot(dx, dy, dz) + 1e-6;
      const rise = (dx * nx + dy * ny + dz * nz) / d - 0.12;
      if (rise > 0) shut += rise * Math.max(0, 1 - d / (reach * 1.4));
    }
    return (shut / TAPS) * 2.4;
  }
}

const TAPS = 16;

/** The part of the light beyond full strength in one colour that spills into all three. */
const SPILL = 0.45;
