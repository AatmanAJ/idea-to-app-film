/**
 * The band. Every instrument is a handful of short recordings in `audio/instruments/<name>/`, from CC0 sample libraries
 * (see audio/CREDITS.md). They are trimmed to the attack, tuned and matched in level, so a file is its note.
 */

export interface Instrument {
  /** The recorded notes, one file each. A note in between is played from the nearest one. */
  readonly notes?: readonly string[];
  /** Or, for an instrument without pitch, how many recorded strokes there are. They are used in turn. */
  readonly strokes?: number;
  /** Where the recordings are, if another instrument already has them. */
  readonly folder?: string;
  /** dB. With these, a part at level 0 sits where it should in the band. */
  readonly level: number;
  readonly highpass?: number;
  readonly lowpass?: number;
  /** Seconds a note takes to come in, and to fade once its written length is over. */
  readonly attack?: number;
  readonly release?: number;
  /** Seconds after which a stroke is damped. Without it, it rings out. */
  readonly ring?: number;
  /** Semitones a stroke is tuned by. */
  readonly tune?: number;
  /** A second and a third player to the left and right, this many cents apart. */
  readonly wide?: number;
  /** dB sent to the hall. */
  readonly hall?: number;
}

export type InstrumentName =
  | "pedal" | "pulse" | "pad" | "choir" | "glow" | "strings"
  | "boom" | "slap" | "clap" | "whip" | "crash" | "clash";

export const INSTRUMENTS: Readonly<Record<InstrumentName, Instrument>> = {
  /** One long, low note of a Roland Juno, faded in so that nobody hears it start. */
  pedal: { folder: "low", notes: ["d2"], level: -8, lowpass: 170, attack: 0.35, release: 0.9, wide: 5 },
  /** The same note, struck. */
  pulse: { folder: "low", notes: ["d2"], level: 0, lowpass: 150, attack: 0.012, release: 0.12 },
  /** Roland Jupiter-4, strings patch. */
  pad: { notes: ["c3", "ds3", "fs3", "a3", "c4", "ds4", "fs4", "a4", "c5", "ds5", "fs5"], level: -24, lowpass: 1900, attack: 0.3, release: 0.8, wide: 9, hall: -10 },
  /** One singer on "ah", kept far back, where the vowel is only warmth. */
  choir: { notes: ["ds3", "fs3", "a3", "c4", "ds4", "fs4", "a4"], level: -24, highpass: 200, lowpass: 2600, attack: 0.3, release: 0.6, wide: 12, hall: -5 },
  /** A vibraphone played with a bow. */
  glow: { notes: ["e4", "g4", "d5", "a5", "e6"], level: -24, attack: 0.3, release: 0.7, wide: 6, hall: -5 },
  /** A section of violins, very quiet. */
  strings: { notes: ["e5", "g5", "b5"], level: -26, highpass: 400, attack: 0.4, release: 0.5, wide: 8, hall: -4 },
  boom: { strokes: 4, level: -4, lowpass: 900, tune: -5, hall: -14 },
  slap: { strokes: 4, level: -10, ring: 0.12, wide: 20, hall: -8 },
  clap: { strokes: 4, level: -12, highpass: 500, lowpass: 9000, ring: 0.09, wide: 25, hall: -6 },
  whip: { strokes: 3, level: -14, highpass: 700, ring: 0.09, wide: 25, hall: -8 },
  crash: { strokes: 2, level: -18, highpass: 500, ring: 0.15, wide: 8, hall: -8 },
  clash: { strokes: 2, level: -16, highpass: 900, ring: 0.14, wide: 8, hall: -8 },
};
