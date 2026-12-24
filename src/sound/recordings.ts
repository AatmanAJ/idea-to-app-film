/**
 * The recordings behind every effect. All of them are real, all are CC0 (see audio/CREDITS.md), and nothing is
 * synthesised. `takes` are the source seconds of clean single sounds; an effect picks one of them.
 */
export interface Recording {
  readonly file: string;
  readonly takes: readonly number[];
  /** Seconds kept after the start of a take. */
  readonly length: number;
  readonly fadeIn?: number;
  readonly fadeOut?: number;
  /** Played backwards: what rang out now rushes in. */
  readonly reversed?: true;
  /** What lands on the cue: the first transient (default), the loudest moment, or the start or end of the take. */
  readonly align?: "attack" | "swell" | "start" | "end";
  readonly highpass?: number;
  readonly lowpass?: number;
}

export const RECORDINGS = {
  /** The keys of a laptop, and a mouse button going down and coming up. */
  key: { file: "laptop-keys.ogg", takes: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], length: 0.09, highpass: 500 },
  /** Only the fingernail on the plastic. */
  tick: { file: "laptop-keys.ogg", takes: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], length: 0.016, highpass: 7000 },
  down: { file: "mouse-click.ogg", takes: [0], length: 0.08, highpass: 120 },
  up: { file: "mouse-click.ogg", takes: [0.2], length: 0.08, highpass: 200 },
  thump: { file: "soft-hit.ogg", takes: [0.004], length: 0.24 },
  /** A shirt, swung past the microphone. */
  cloth: { file: "shirt-whoosh.ogg", takes: [6.6, 9.55, 0.45], length: 0.62, fadeIn: 0.1, fadeOut: 0.3, align: "swell", highpass: 90 },
  silk: { file: "silk.ogg", takes: [0], length: 0.15, fadeOut: 0.05, align: "swell" },
  /** A fishing rod through the air. */
  rod: { file: "fishing-rod.ogg", takes: [0], length: 0.18, fadeIn: 0.02, fadeOut: 0.06, align: "swell" },
  /** A gust of wind with nothing left of it but the pressure. */
  rumble: { file: "wind-gust.ogg", takes: [0.45], length: 1.55, fadeIn: 0.4, fadeOut: 0.4, align: "swell", lowpass: 260 },
  /** The steady middle of the same gust: the air in the room. */
  air: { file: "wind-gust.ogg", takes: [0.8, 0.9], length: 1.05, fadeIn: 0.35, fadeOut: 0.35, align: "start", highpass: 60 },
  /** Beads rolling over the skin of an ocean drum. */
  surf: { file: "ocean-drum.ogg", takes: [0], length: 2.1, fadeIn: 0.4, fadeOut: 0.8, align: "start", highpass: 700 },
  spray: { file: "ocean-drum.ogg", takes: [0, 0.13], length: 1.6, fadeIn: 1.2, fadeOut: 0.12, align: "end", highpass: 7000 },
  /** A finger on the rim of a wine glass. */
  rub: { file: "wine-glass-rub.ogg", takes: [0.2], length: 1.3, fadeIn: 0.08, fadeOut: 0.12, align: "start", highpass: 300 },
  bead: { file: "glass-beads.ogg", takes: [0], length: 0.7, fadeIn: 0.05, fadeOut: 0.2, align: "start", highpass: 1500 },
  shard: { file: "porcelain-shards.ogg", takes: [0, 0.6, 1.2, 1.8, 2.4, 3], length: 0.16, highpass: 900 },
  bells: { file: "bell-tree.ogg", takes: [0, 1.5, 3], length: 1.4, fadeOut: 0.4 },
  inhale: { file: "bell-tree.ogg", takes: [0.31, 3.1], length: 0.13, fadeIn: 0.06, fadeOut: 0.04, reversed: true, align: "end", highpass: 3400, lowpass: 5600 },
  /** A cymbal that was choked: first how it rushes in, then how it bursts. */
  hiss: { file: "cymbal-sizzle.ogg", takes: [0, 0.03], length: 0.28, fadeIn: 0.2, fadeOut: 0.012, align: "end", highpass: 1200 },
  sizzle: { file: "cymbal-sizzle.ogg", takes: [0.28, 0.265], length: 0.5, fadeOut: 0.3, highpass: 2000 },
  /** Cymbals: one rolled softly until it blooms, one played backwards. */
  bloom: { file: "cymbal-swell.ogg", takes: [0], length: 2.2, fadeOut: 0.8, align: "swell", highpass: 1500 },
  rush: { file: "reversed-cymbal.ogg", takes: [1.7], length: 0.9, fadeIn: 0.2, fadeOut: 0.03, align: "end", highpass: 300 },
  /** The floor giving way. */
  fall: { file: "sub-drop.ogg", takes: [0.75], length: 1.1, fadeIn: 0.012, fadeOut: 0.36, highpass: 24 },
} as const satisfies Record<string, Recording>;

export type SoundName = keyof typeof RECORDINGS;
