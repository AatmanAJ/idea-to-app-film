/** One visible spot, as a material sees it. The renderer fills in where it is; the material says what it is made of. */
export interface Surface {
  /** Position on the thing itself, before it is posed. */
  x: number; y: number; z: number;
  /** Unit normal in the room, facing the camera. */
  nx: number; ny: number; nz: number;
  /** Surface coordinates. */
  u: number; v: number;

  /** Colour in linear light. */
  r: number; g: number; b: number;
  roughness: number;
  /** Mirror reflection seen straight on: 0.04 for paint and plastic. */
  gloss: number;
  /** 0 or 1: a metal tints its reflections. */
  metal: number;
  /** How much of the room's light it scatters: 1 for paint, 0 for a metal or a screen. */
  matt: number;
  /** Light of its own. */
  glow: number;
}

export type Material = (surface: Surface) => void;

export type Rgb = readonly [number, number, number];

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** `#rrggbb` in linear light. */
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255)) as unknown as Rgb;

export interface Finish {
  readonly roughness?: number;
  readonly gloss?: number;
  readonly metal?: boolean;
  /** How much of its own colour it sends out by itself. */
  readonly glow?: number;
}

/** A material that is the same all over. */
export function plain([r, g, b]: Rgb, { roughness = 0.6, gloss = 0.04, metal = false, glow = 0 }: Finish = {}): Material {
  return (s) => {
    s.r = r;
    s.g = g;
    s.b = b;
    s.roughness = roughness;
    s.gloss = gloss;
    s.metal = metal ? 1 : 0;
    s.matt = metal ? 0 : 1;
    s.glow = glow;
  };
}
