import type { Ride, Softening } from "./dsp.ts";

/** The narration, phrase by phrase, cut from six takes of one stock voice (see audio/CREDITS.md). */
export interface Phrase {
  readonly text: string;
  readonly take: "bright" | "warm" | "soft" | "crisp" | "lift" | "round";
  /** Source seconds of the phrase in its take. */
  readonly from: number;
  readonly to: number;
  /** Film seconds where it starts. */
  readonly at: number;
  /** Tempo change without a pitch change, to sit on the picture. */
  readonly tempo?: number;
  /** Level change in dB, to match the takes to each other. */
  readonly level?: number;
  /** Tone controls: `[hz, dB, width]`, the width as a Q. */
  readonly tone?: readonly (readonly [number, number, number])[];
}

export const NARRATION: readonly Phrase[] = [
  { text: "Got an idea?", take: "bright", from: 0.04, to: 0.87, at: 0.05, tempo: 1.035 },
  { text: "Just describe it.", take: "warm", from: 1.115, to: 1.95, at: 0.855, tempo: 0.915, level: 0.6 },
  { text: "Watch it", take: "soft", from: 2.89, to: 3.435, at: 3, tempo: 0.895, level: 1.5 },
  { text: "come to life.", take: "soft", from: 3.46, to: 4.5, at: 3.68, tempo: 1.115, level: 1 },
  { text: "Appy", take: "crisp", from: 0.098, to: 0.44, at: 5.31, tempo: 0.88, level: 0.6, tone: [[2600, 13, 0.7]] },
  { text: "Pie.", take: "bright", from: 5.797, to: 6.298, at: 5.677, tempo: 1.12, level: 1.1 },
  { text: "From i…", take: "lift", from: 2.996, to: 3.352, at: 6.105, tempo: 0.76, level: 0.8 },
  { text: "…dea", take: "lift", from: 3.352, to: 3.795, at: 6.573, tempo: 0.95, level: 0.8 },
  { text: "to", take: "round", from: 2.95, to: 3.125, at: 7.075, tempo: 0.74, level: -0.5, tone: [[2000, 9, 0.5]] },
  { text: "a…", take: "warm", from: 7.748, to: 8.05, at: 7.302, tempo: 0.88, level: 3.4 },
  { text: "…pp.", take: "warm", from: 8.125, to: 8.242, at: 7.664, level: -1 },
];

/** The hand on the fader, as [film second, dB], where the voice has to come forward. */
export const VOICE_FADER: Ride = [
  [0, 5], [0.8, 5], [0.85, 0], [1.25, 0], [1.3, 2], [1.6, 2], [1.7, 0],
  [4.42, 0], [4.53, -11], [4.62, -12], [4.7, 0], [5.25, 0], [5.3, 7], [5.48, 7], [5.55, 2], [5.7, 0], [6.1, 0], [6.15, 6], [6.33, 6], [6.4, 11], [6.54, 11],
  [6.6, 1], [6.75, 2], [6.95, 8], [7.05, 8], [7.1, 5], [7.18, 5], [7.24, 11], [7.29, 11], [7.33, 5],
];

/** Consonants that come too close, in film seconds. */
export const CONSONANTS: readonly Softening[] = [
  { from: 0.87, to: 0.945, hz: 3000, db: 12 },
  { from: 1.145, to: 1.26, hz: 1900, db: 24 },
  { from: 3.32, to: 3.45, hz: 2000, db: 22 },
  { from: 3.68, to: 3.76, hz: 3000, db: 10 },
  { from: 4.44, to: 4.67, hz: 1900, db: 22 },
  { from: 6.1, to: 6.16, hz: 2500, db: 9 },
  { from: 6.555, to: 6.64, hz: 1900, db: 20 },
  { from: 7.065, to: 7.12, hz: 2200, db: 22 },
  { from: 7.66, to: 7.8, hz: 800, db: 22 },
];
