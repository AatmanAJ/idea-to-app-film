/**
 * Where every effect sits, in film seconds. The picture moves in sixtieths of a second, sounds do not have to: the keys
 * are played at the speed of fingers. The mixer puts the recording's landing point on that exact sample.
 */
import type { SoundName } from "./recordings.ts";
import { DROP, STEP } from "./score.ts";

export interface Effect {
  readonly sound: SoundName;
  readonly at: number;
  /** Peak level before mastering, in dBFS. */
  readonly level: number;
  readonly take?: number;
  /** Semitones, by varispeed. With `to`, the pitch slides there. */
  readonly pitch?: number;
  readonly to?: number;
  /** Seconds to keep, when the recording's own length is too much. */
  readonly length?: number;
  /** -1 left to 1 right. */
  readonly pan?: number;
}

type Options = Partial<Omit<Effect, "sound" | "at" | "level">>;

const hit = (sound: SoundName, at: number, level: number, options: Options = {}): Effect => ({ sound, at, level, ...options });

/** The same gesture twice, from two takes, one on each side. */
const both = (sound: SoundName, at: number, level: number, options: Options = {}): Effect[] => [
  hit(sound, at, level, { take: 0, pan: -1, ...options }),
  hit(sound, at + 0.008, level - 1, { take: 1, pan: 1, ...options, pitch: (options.pitch ?? 0) - 0.7 }),
];

/** Fingers: `[second, dB]` for each key that is heard. The other letters go under. */
const KEYS: readonly (readonly [number, number])[] = [
  [0.987, -17], [1.071, -16], [1.121, -14], [1.172, -14], [1.243, -16], [1.328, -20],
  [1.386, -17], [1.471, -15], [1.521, -13], [1.605, -21], [1.671, -16], [1.751, -17],
];

/** Air for as long as it is wanted: the same second of wind, slowed down and laid end to end. */
const breeze = (from: number, to: number, level: number, pitch: number): Effect[] => {
  const length = 1.05 * 2 ** (-pitch / 12);
  const step = length * 0.62;
  return Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => both("air", from + i * step, level, { pitch })).flat();
};

const QUESTION: readonly Effect[] = [
  ...breeze(0, 1.4, -26, -2),
  ...breeze(0.1, 4.4, -23, -14),

  hit("surf", -0.3, -36, { length: 1.7 }),
  hit("thump", 0.021, -8, { pitch: -3 }),
  hit("silk", 0.028, -14, { pitch: 5 }),
  // The words settle and change colour.
  ...both("cloth", 0.5, -31, { pitch: 5 }),
  // They leave, and the field comes in.
  ...both("rod", 0.87, -14, { pitch: -3 }),
  ...both("cloth", 0.88, -12, { pitch: 3 }),
];

const PROMPT: readonly Effect[] = [
  ...KEYS.flatMap(([at, level], i) => {
    const options = { take: i, pan: i % 2 ? 0.08 : -0.08, pitch: 2 };
    return [hit("key", at, level + 3, options), hit("tick", at, level + 7, options)];
  }),
  // The hand glides in from below.
  hit("rub", 2.02, -35, { pitch: 7, to: -4, length: 0.33, pan: 0.3 }),
  hit("rub", 2.03, -37, { pitch: 7.3, to: -3.6, length: 0.33, pan: -0.5 }),
  // A breath of bells before the button goes down.
  ...both("inhale", 2.63, -22),
];

const PRESS: readonly Effect[] = [
  hit("down", 2.573, -13),
  hit("key", 2.574, -18, { take: 3, pitch: -8 }),
  hit("up", 2.656, -19),
  hit("key", 2.657, -18, { take: 5, pitch: -7 }),
  hit("bells", 2.66, -36, { take: 2, length: 0.7 }),
  // Red floods the screen, and it starts to snow.
  ...both("cloth", 2.95, -29, { pitch: -4 }),
  hit("surf", 3.1, -31),
  hit("bead", 3.3, -40, { pan: -0.6, pitch: 5 }),
  hit("bead", 3.72, -38, { pan: 0.6, pitch: 7 }),
];

const PHONE: readonly Effect[] = [
  ...both("spray", 3.85, -26, { length: 1.1 }),
  ...both("spray", 4.66, -17, { length: 1.2 }),
  ...both("bloom", 4.45, -31),
  ...both("hiss", DROP, -31, { pitch: -5 }),
  ...both("rumble", 3.7, -14, { pitch: 5 }),
  ...both("rumble", 4.3, -15, { pitch: 4 }),
  hit("rumble", 4.62, -20),
  ...both("rush", DROP - 0.005, -29),
  // The cut to the front of the phone.
  hit("fall", DROP - 0.02, -17, { pitch: 0, to: -9, length: 0.75 }),
  hit("thump", DROP, -21, { pitch: -7 }),
  ...both("sizzle", DROP + 0.004, -17, { length: 0.32 }),
];

const LOGO: readonly Effect[] = [
  ...breeze(DROP, 7.2, -21, -16),
  // The phone is swept away.
  ...both("cloth", 5.24, -26, { pitch: 2 }),
  // Petals land one after another.
  ...[5.43, 5.51, 5.56, 5.665, 5.745, 5.82, 5.9].map((at, i) =>
    hit("shard", at, -27 - (i % 3), { take: i, pan: i % 2 ? 0.6 : -0.6, pitch: -3 })),
  // The mark shrinks to make room for the words.
  ...both("rod", 6.1, -28),
  hit("silk", 6.16, -29, { pan: 0.3 }),
];

/** Small things that keep the grid moving after the drop, from loud to barely there. */
const TICKS: readonly Effect[] = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map((step, i) =>
  hit("shard", DROP + step * STEP, -20 - i * 0.6, { take: i + 2, pan: i % 2 ? -0.35 : 0.35, pitch: -5 }));

export const EFFECTS: readonly Effect[] = [...QUESTION, ...PROMPT, ...PRESS, ...PHONE, ...LOGO, ...TICKS];
