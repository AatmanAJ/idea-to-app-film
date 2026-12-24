import opentype from "opentype.js";

export const FONT_FILES = {
  headline: "Inter-Medium.ttf",
  typed: "Inter-Regular.ttf",
  lockup: "Inter-Lockup.ttf",
  app: "Arimo-Regular.ttf",
  appBold: "Arimo-Bold.ttf",
} as const satisfies Readonly<Record<string, string>>;

export type FontName = keyof typeof FONT_FILES;

/** One path command in em units, y down: move, line, quadratic, cubic or close. */
type Command =
  | readonly ["M" | "L", number, number]
  | readonly ["Q", number, number, number, number]
  | readonly ["C", number, number, number, number, number, number]
  | readonly ["Z"];

/**
 * The app's face is a neighbour of Arimo with the same widths: its capitals and numerals are a little taller, and its 1
 * stands on a bare stem. Both are made up for here.
 */
const TALLER = 1.042;
const TALL = /[A-Z0-9%!]/;
const BARE_ONE: Partial<Record<FontName, readonly Command[]>> = {
  app: [
    ["M", 0.373, 0], ["L", 0.285, 0], ["L", 0.285, -0.56], ["Q", 0.215, -0.495, 0.109, -0.453], ["L", 0.109, -0.538],
    ["Q", 0.185, -0.574, 0.24, -0.625], ["Q", 0.292, -0.672, 0.316, -0.719], ["L", 0.373, -0.719], ["Z"],
  ],
  appBold: [
    ["M", 0.392, 0], ["L", 0.254, 0], ["L", 0.254, -0.535], ["Q", 0.18, -0.463, 0.079, -0.432], ["L", 0.079, -0.557],
    ["Q", 0.132, -0.575, 0.194, -0.625], ["Q", 0.257, -0.672, 0.28, -0.719], ["L", 0.392, -0.719], ["Z"],
  ],
};

export interface Glyph {
  readonly commands: readonly Command[];
  readonly advance: number;
}

const fonts = new Map<FontName, opentype.Font>();
const glyphs = new Map<string, Glyph>();
const kerning = new Map<string, number>();

export function registerFont(name: FontName, file: ArrayBuffer): void {
  fonts.set(name, opentype.parse(file));
}

function fontOf(name: FontName): opentype.Font {
  const face = fonts.get(name);
  if (!face) throw new Error(`font "${name}" is not registered`);
  return face;
}

export function glyph(font: FontName, char: string): Glyph {
  const key = font + char;
  const cached = glyphs.get(key);
  if (cached) return cached;
  const face = fontOf(font);
  const source = face.charToGlyph(char);
  const commands = source.getPath(0, 0, 1).commands.map((c): Command => {
    switch (c.type) {
      case "M": case "L": return [c.type, c.x, c.y];
      case "Q": return ["Q", c.x1, c.y1, c.x, c.y];
      case "C": return ["C", c.x1, c.y1, c.x2, c.y2, c.x, c.y];
      default: return ["Z"];
    }
  });
  const made = { commands: asInApp(font, char, commands), advance: (source.advanceWidth ?? 0) / face.unitsPerEm };
  glyphs.set(key, made);
  return made;
}

function asInApp(font: FontName, char: string, commands: readonly Command[]): readonly Command[] {
  const one = BARE_ONE[font];
  if (!one || !TALL.test(char)) return commands;
  if (char === "1") return one;
  return commands.map((command) => command.map((v, i) => (typeof v === "number" && i % 2 === 0 ? v * TALLER : v)) as unknown as Command);
}

/** How far the second of two letters moves from its usual place, in em. */
export function kern(font: FontName, left: string, right: string): number {
  if (!left) return 0;
  const key = `${font}${left}${right}`;
  const cached = kerning.get(key);
  if (cached !== undefined) return cached;
  const face = fontOf(font);
  const made = face.getKerningValue(face.charToGlyph(left), face.charToGlyph(right)) / face.unitsPerEm;
  kerning.set(key, made);
  return made;
}

/** Width of a line in units of its font size. `tracking` is extra space per glyph, in em. */
export const measure = (font: FontName, text: string, tracking = 0): number => {
  let width = 0;
  let previous = "";
  for (const char of text) {
    width += kern(font, previous, char) + glyph(font, char).advance + tracking;
    previous = char;
  }
  return width - (text ? tracking : 0);
};
