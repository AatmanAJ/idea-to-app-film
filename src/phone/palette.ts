/** What the phone is made of. The numbers are the material numbers of its mesh. */
import { toLight } from "../engine/color.ts";
import { clamp, progress } from "../engine/ease.ts";
import { plain, rgb, type Material, type Rgb } from "../render3d/surface.ts";

export const RED = 0;
export const PANEL = 1;
export const GOLD = 2;
export const RIBBON = 3;
export const STAR = 4;
export const FROST = 5;
export const PLATEAU = 6;
export const BARREL = 7;
export const RING = 8;
export const IRIS = 9;
export const DOME = 10;
export const FLASH = 11;
export const SENSOR = 12;
export const GLASS_FRONT = 13;
export const BEZEL = 14;
export const FLOOR = 15;
export const TRIM = 16;
export const EDGE = 17;
export const COLLAR = 18;
export const HOLE = 19;
export const PEARL = 20;
export const LINE = 21;
export const FRONT_TRIM = 22;

/** Where the picture lies on the front of the phone. */
const GLASS = { x: 0.31, y: -0.23, halfWidth: 51.44, halfHeight: 108.29 };

/** Coloured silicone: it loses light towards the bottom of the phone, and its left and lower sides shimmer when they are seen edge-on. */
const silicone = ([r, g, b]: Rgb, roughness: number, gloss: number, loss: number): Material => (s) => {
  const lit = 1 - loss * progress(s.y, -70, 108) ** 1.5;
  s.r = r * lit;
  s.g = g * lit;
  s.b = b * lit;
  s.roughness = roughness;
  s.gloss = gloss + 0.28 * progress(-s.nx, 0.88, 1) + 0.1 * progress(s.ny, 0.7, 0.95);
  s.metal = 0;
  s.matt = 1;
  s.glow = 0;
};

/** Dark glass with a violet ring in it, a blue arc round that, and one lamp: two small white spots on a larger blue one. */
const dome: Material = (s) => {
  const reach = Math.hypot(s.u, s.v);
  const ring = progress(reach, 0.44, 0.52) * (1 - progress(reach, 0.76, 0.84));
  const arc = (1 - progress(Math.abs(reach - 0.93), 0.01, 0.06)) * progress(-s.u - 0.5 * s.v, -0.2, 0.7);
  const spot = (u: number, v: number, size: number): number => 1 - progress(Math.hypot(s.u - u, s.v - v), size * 0.3, size);
  const core = Math.max(spot(0.37, -0.25, 0.11), 0.7 * spot(0.24, -0.24, 0.09));
  const lamp = spot(0.3, -0.19, 0.26);
  s.r = 0.078 - 0.022 * ring + 0.02 * lamp + 0.4 * core;
  s.g = 0.06 - 0.016 * ring + 0.01 * arc + 0.04 * lamp + 0.4 * core;
  s.b = 0.068 + 0.004 * ring + 0.05 * arc + 0.2 * lamp + 0.4 * core;
  s.roughness = 0.35;
  s.gloss = 0.004;
  s.metal = 0;
  s.matt = 1;
  s.glow = 0.1 + 0.5 * Math.max(lamp, core);
};

/** The dark collar around a lens, turned on a lathe: fine grooves that run around it. */
const collar: Material = (s) => {
  const groove = 0.9 + 0.18 * Math.cos(s.v * 25);
  s.r = 0.062 * groove;
  s.g = 0.043 * groove;
  s.b = 0.06 * groove;
  s.roughness = 0.5;
  s.gloss = 0.006;
  s.metal = 0;
  s.matt = 1;
  s.glow = 0;
};

/** The flash: warm white with fine rings pressed into its lens. */
const flash: Material = (s) => {
  const ring = 0.5 + 0.5 * Math.cos(Math.hypot(s.u, s.v) * 40);
  s.r = 0.7 - 0.07 * ring;
  s.g = 0.61 - 0.07 * ring;
  s.b = 0.53 - 0.07 * ring;
  s.roughness = 0.6;
  s.gloss = 0.04;
  s.metal = 0;
  s.matt = 1;
  s.glow = 0.3;
};

/** The dark window under the flash, with a ring inside it. */
const sensor: Material = (s) => {
  const reach = Math.hypot(s.u, s.v);
  const ring = progress(reach, 0.3, 0.42) * (1 - progress(reach, 0.62, 0.74));
  s.r = 0.05 - 0.028 * ring;
  s.g = 0.032 - 0.018 * ring;
  s.b = 0.042 - 0.02 * ring;
  s.roughness = 0.5;
  s.gloss = 0.01;
  s.metal = 0;
  s.matt = 1;
  s.glow = 0.2;
};

/** A picture on glass that shines by itself: straight RGBA, stretched over the box from (x0, y0) to (x1, y1) of the phone. */
export interface Display {
  readonly pixels: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

const CODES = Float64Array.from({ length: 256 }, (_, code) => toLight(code / 255));

/** The glass of the front. Seen from the back x runs the other way, so the picture is laid on from right to left. */
const display = ({ pixels, width, height }: Display): Material => (s) => {
  const u = clamp((GLASS.x - s.x) / (2 * GLASS.halfWidth) + 0.5) * (width - 1.001);
  const v = clamp((s.y - GLASS.y) / (2 * GLASS.halfHeight) + 0.5) * (height - 1.001);
  const [column, row] = [Math.floor(u), Math.floor(v)];
  const [fx, fy] = [u - column, v - row];
  const at = (row * width + column) * 4;
  const channel = (c: number): number =>
    (CODES[pixels[at + c]] * (1 - fx) + CODES[pixels[at + 4 + c]] * fx) * (1 - fy) +
    (CODES[pixels[at + width * 4 + c]] * (1 - fx) + CODES[pixels[at + width * 4 + 4 + c]] * fx) * fy;
  s.r = channel(0);
  s.g = channel(1);
  s.b = channel(2);
  s.roughness = 1;
  s.gloss = 0;
  s.metal = 0;
  s.matt = 0;
  s.glow = 1;
};

interface Lamp {
  /** Where it stands, seen from the phone: a direction of length 1. */
  readonly from: readonly [number, number, number];
  readonly light: Rgb;
  /** The higher, the smaller the spot it leaves. */
  readonly tight: number;
}

/** Gold as a jeweller would light it: the same all over, but for the soft spots that a few lamps leave on it. */
const lamplit = ([r, g, b]: Rgb, lamps: readonly Lamp[]): Material => (s) => {
  s.r = r;
  s.g = g;
  s.b = b;
  for (const { from, light, tight } of lamps) {
    const facing = Math.max(0, s.nx * from[0] + s.ny * from[1] + s.nz * from[2]) ** tight;
    s.r += light[0] * facing;
    s.g += light[1] * facing;
    s.b += light[2] * facing;
  }
  s.roughness = 1;
  s.gloss = 0;
  s.metal = 0;
  s.matt = 0;
  s.glow = 1;
};

/** One lamp beside the camera, and two above it that draw the bright line along the ribbon: a warm one and a small white one. */
const RIBBON_LAMPS: readonly Lamp[] = [
  { from: [0.08, -0.14, -0.99], light: [0.94, 0.53, 0.06], tight: 20 },
  { from: [0.15, -0.71, -0.68], light: [1.6, 0.8, 0.12], tight: 20 },
  { from: [0.09, -0.86, -0.5], light: [0.12, 0.14, 0.38], tight: 50 },
];

/** Its facets flash one after the other as the phone turns past these two. */
const STAR_LAMPS: readonly Lamp[] = [
  { from: [-0.21, -0.48, -0.85], light: [0.85, 0.54, 0.3], tight: 36 },
  { from: [0.34, -0.31, -0.88], light: [2.5, 1.75, 0.7], tight: 15 },
];

/** The buttons are lit from the right, glow warm from behind, and flash for a few frames as they swing past the camera. */
const BUTTON_LAMPS: readonly Lamp[] = [
  { from: [0.97, -0.16, -0.2], light: [0.11, 0.3, 0], tight: 3.5 },
  { from: [0.6, -0.35, 0.72], light: [0.8, 0.02, 0.08], tight: 1 },
  { from: [0.25, -0.33, -0.91], light: [1.9, 1.25, 0.3], tight: 34 },
];

/** A sheen that runs over the black frame of the glass while the phone turns. */
const BEZEL_LAMPS: readonly Lamp[] = [{ from: [-0.54, -0.32, -0.775], light: [0.11, 0.09, 0.09], tight: 200 }];

/** The gold line on the front catches the light on its right side only. */
const TRIM_LAMPS: readonly Lamp[] = [{ from: [0.85, -0.1, -0.52], light: [0.95, 0.42, 0.26], tight: 2 }];

/** Bright on the side of the lenses that points at the window to the left, and a little on the other one. */
const RIM_LAMPS: readonly Lamp[] = [
  { from: [-0.62, -0.38, -0.69], light: [0.4, 0.34, 0.35], tight: 16 },
  { from: [0.7, -0.2, -0.68], light: [0.3, 0.26, 0.27], tight: 18 },
];

/** Everything but the picture on the front. */
const BODY: readonly Material[] = [
  silicone(rgb("#dd0b30"), 0.6, 0.022, 0.18),
  silicone(rgb("#c61530"), 0.7, 0.018, 0.22),
  lamplit([0.21, 0.12, 0.018], BUTTON_LAMPS),
  lamplit([0.437, 0.24, 0.025], RIBBON_LAMPS),
  lamplit([0.54, 0.33, 0.11], STAR_LAMPS),
  plain(rgb("#dc8c66"), { roughness: 0.6, glow: 0.35 }),
  plain(rgb("#625056"), { roughness: 0.45, gloss: 0.012 }),
  plain(rgb("#5c484e"), { roughness: 0.45, gloss: 0.025, glow: 0.3 }),
  plain(rgb("#494045"), { roughness: 0.4, gloss: 0.03 }),
  plain(rgb("#53474d"), { roughness: 0.4, gloss: 0.01 }),
  dome,
  flash,
  sensor,
  plain(rgb("#2a2422"), { roughness: 0.5, gloss: 0 }),
  lamplit([0.032, 0.0235, 0.0215], BEZEL_LAMPS),
  plain(rgb("#a80f22"), { roughness: 0.5, gloss: 0.04 }),
  plain(rgb("#b8692b"), { roughness: 0.6, metal: true, glow: 0.4 }),
  lamplit([0.05, 0.037, 0.043], RIM_LAMPS),
  collar,
  plain(rgb("#2b2326"), { roughness: 0.6, gloss: 0.01 }),
  plain(rgb("#e2857e"), { roughness: 0.6, glow: 0.35 }),
  lamplit([0.052, 0.041, 0.038], BEZEL_LAMPS),
  lamplit([0.3, 0.12, 0.045], TRIM_LAMPS),
];

/** The materials with a picture on the front. */
export const materialsWith = (picture: Display): readonly Material[] => BODY.with(GLASS_FRONT, display(picture));
