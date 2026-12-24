/**
 * The score, written out: D with its ninth and sixth at 98 BPM. It is counted from one place, the cut to the front of the
 * phone at 4.671 s. Everything before leans towards that moment, everything after walks away from it.
 *
 * A line is a row of steps, a sixteenth each. For an instrument with notes they are separated by spaces:
 *
 *   d2        a note            .    nothing (a held note stops here)
 *   =         hold it on        d4+a4  a chord
 *   fs4       F sharp           d2! d2~  loud, and barely there
 *
 * For one without, each character is a step: X loud, x normal, o soft, anything but a space nothing.
 */
import type { Ride } from "./dsp.ts";
import type { InstrumentName } from "./instruments.ts";

export const STEP = 60 / 98 / 4;
/** Film seconds of the downbeat. */
export const DROP = 4.671;

export interface Part {
  readonly instrument: InstrumentName;
  /** Film seconds at which the line starts. */
  readonly at: number;
  readonly line: string;
  readonly level: number;
  /** dB by which the line grows from its first step to its last, where it has its level. Below zero it dies away. */
  readonly rise?: number;
  /** Semitones each note slides by before it ends. */
  readonly glide?: number;
  /** Seconds a note takes to come in, or to fade once it is over, instead of the instrument's own. */
  readonly attack?: number;
  readonly release?: number;
}

type Options = Partial<Pick<Part, "level" | "rise" | "glide" | "attack" | "release">>;

const play = (instrument: InstrumentName, step: number, line: string, options: Options = {}): Part =>
  ({ instrument, at: DROP + step * STEP, line, level: 0, ...options });

/** Steps before the downbeat at which a film second falls. */
const before = (seconds: number): number => (seconds - DROP) / STEP;

const hold = (chord: string, steps: number): string => `${chord}${" =".repeat(Math.round(steps) - 1)}`;

const OPENING = before(0.03);
const PRESSED = before(2.66);
const SNOW = before(3.2);

const QUIET = "d3+a3+d4+e4+fs4";
const LIFTED = "d3+a3+d4+e4~+b4";
const ARRIVED = "d3+a3+d4+a4";

export const SCORE: readonly Part[] = [
  // 0 s: the floor of the film, a low D, and a chord with no hurry in it.
  play("pedal", OPENING, hold("d2", 9), { attack: 0.02, level: 6 }),
  ...[0, 5].map((step) => play("pedal", OPENING + step, hold("d1", 6), { level: -1, attack: step ? undefined : 0.05 })),
  ...[0, 5].map((step) => play("pedal", OPENING + step, hold("a2", 6), { level: step ? -6 : 0, attack: step ? undefined : 0.05 })),
  // It steps back when the voice stops, and is gone before the button is: that silence belongs to the hand.
  play("pedal", OPENING + 8, hold("d2", 3), { level: 1, release: 0.35 }),
  play("pedal", OPENING + 11, hold("d2", 6), { level: -7, rise: 6, release: 0.15 }),
  play("pedal", OPENING + 10, hold("d1", 6), { level: -11 }),
  play("pedal", OPENING + 10, hold("a2", 6), { level: -14 }),
  play("pad", OPENING, hold(QUIET, 17), { attack: 0.08, level: -8 }),
  play("glow", OPENING, hold("a4+e5", 12), { level: -18, attack: 0.1 }),
  play("glow", OPENING, hold("e6+fs6", 16), { level: -21, rise: -6, attack: 0.1 }),
  play("pedal", before(2.31), "c1 =", { level: 1, rise: 7, attack: 0.1, release: 0.05 }),

  // 2.66 s: the button. A chord opens upwards, and keeps opening until the phone turns to face us.
  play("pad", PRESSED, hold(LIFTED, 13), { rise: 6, level: 0, release: 0.1 }),
  play("pedal", PRESSED + 2, hold("d2", 5), { level: -2, rise: 14 }),
  play("pedal", PRESSED + 6, hold("d2", 7), { level: 3, rise: 5, release: 0.1 }),
  play("pedal", PRESSED + 6, hold("d1", 7), { level: 8, rise: 6, release: 0.1 }),
  play("glow", PRESSED, hold("b5", 13), { rise: 8, level: 7, release: 0.12 }),
  play("strings", PRESSED + 1, hold("b5", 12), { rise: 8, level: 9, release: 0.1 }),
  play("choir", SNOW, hold("d4+a4+b4", 9.6), { rise: 8, level: 0, release: 0.08 }),
  play("glow", SNOW + 1, hold("e6", 8.6), { rise: 6, level: 9, release: 0.1 }),
  play("strings", SNOW + 2, hold("b6", 7.6), { rise: 8, level: 8, release: 0.08 }),
  play("pulse", before(3.7), hold("d2", 6), { glide: -10, rise: 10, level: -2, attack: 0.3, release: 0.05 }),

  // 4.67 s: the drop. The bass walks D, C, G. The drums crunch on every other step and die away, twice.
  play("boom", 0, "o.x...x.o...x......."),
  play("pulse", 0, "d1~ = c1 = . . c1 = g1 = d1 = c1 = . g1~ c1 = d1 =", { level: -2 }),
  play("pulse", 4, "g1 = d2 = d2 = . . d2 = . . g1 = d2 =", { level: -5 }),
  play("crash", 0, "X...........o.......", { level: -4 }),
  play("clash", 0, "X...........o.......", { level: -4 }),
  ...(["clap", "whip"] as const).flatMap((instrument) => [
    play(instrument, 0, "o.x.x.x.x.x", { level: -20, rise: -15 }),
    play(instrument, 12, "x.x.x.x.x", { level: -16, rise: -8 }),
  ]),
  play("slap", 0, "..x.x..ox...x.....o.", { level: -6 }),
  play("pad", 0, hold(ARRIVED, 21), { attack: 0.03, level: -4 }),
  play("glow", 0, hold("d5+a5", 21), { attack: 0.02, level: 1 }),
  play("glow", 0.5, hold("d6", 20), { attack: 0.05, level: 3 }),
  play("strings", 0, hold("a5+d6", 21), { attack: 0.02, level: -3 }),
  play("choir", 0, hold("d4+fs4+a4~", 21), { attack: 0.05, level: 0 }),
];

/** The hand on the fader, as [film second, dB]. */
export const FADER: Ride = [[0, 0], [5.24, 0], [5.3, -2], [5.46, -2], [5.56, 0], [6.2, 0], [7, -4], [7.55, -8], [7.8, -11]];
