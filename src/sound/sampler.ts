/** Plays the score: finds the recording for each note, tunes it, shapes it and lays it on the beat. */
import { seeded } from "../engine/random.ts";
import { decibels, decode, excerpt, RATE, silence, type Clip } from "./clip.ts";
import { attack, fade, highpass, lowpass, mix, repitch, reverb, ride, type Room } from "./dsp.ts";
import { INSTRUMENTS, type InstrumentName } from "./instruments.ts";
import { SCORE, STEP, type Part } from "./score.ts";

/** One note or stroke of a line, before it is given a sound. */
export interface Event {
  /** Steps from the start of the line, and how many it lasts. */
  readonly step: number;
  readonly steps: number;
  /** MIDI number; strokes have none. */
  readonly pitch?: number;
  /** dB against the rest of the line. */
  readonly accent: number;
}

const ACCENTS: Readonly<Record<string, number>> = { X: 3, x: 0, o: -6, "!": 3, "~": -6 };
const SEMITONES: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const NOTE = /^([a-g])(s?)(\d)$/;

/** "b1" is 35, "a4" is 69, "fs5" (F sharp) is 78. */
export function midi(note: string): number {
  const [, letter, sharp, octave] = NOTE.exec(note) ?? [];
  if (!letter) throw new Error(`"${note}" is not a note`);
  return 12 * (Number(octave) + 1) + SEMITONES[letter] + sharp.length;
}

/** Reads a line in the notation of score.ts. */
export function read({ instrument, line }: Pick<Part, "instrument" | "line">): Event[] {
  if (INSTRUMENTS[instrument].strokes) {
    return [...line.replace(/\s/g, "")].flatMap((mark, step) =>
      mark in ACCENTS ? [{ step, steps: 1, accent: ACCENTS[mark] }] : []);
  }
  const cells = line.trim().split(/\s+/);
  return cells.flatMap((cell, step) => {
    if (cell === "." || cell === "=") return [];
    let steps = 1;
    while (cells[step + steps] === "=") steps++;
    return cell.split("+").map((note) => {
      const [, name, accent] = /^(.*?)([!~]?)$/.exec(note)!;
      return { step, steps, pitch: midi(name), accent: ACCENTS[accent] ?? 0 };
    });
  });
}

/** How many steps a line has. */
const span = ({ instrument, line }: Pick<Part, "instrument" | "line">): number =>
  INSTRUMENTS[instrument].strokes ? line.replace(/\s/g, "").length : line.trim().split(/\s+/).length;

/** Nobody plays like a machine: each note strays by up to this much. */
const LOOSE = { seconds: 0.003, db: 0.8 };
/** The players at the sides come in a moment after the one in the middle. */
const LATE = { left: 0.013, right: 0.019 };
const HALL: Room = { seconds: 1.9, damping: 4200 };

const recordings = new Map<string, Clip>();

function recording(name: InstrumentName, file: string): Clip {
  const path = `${name}/${file}`;
  let clip = recordings.get(path);
  if (!clip) {
    const { folder = name, lowpass: above, highpass: below } = INSTRUMENTS[name];
    clip = decode(`audio/instruments/${folder}/${file}.ogg`);
    if (above) lowpass(clip, above);
    if (below) highpass(clip, below);
    recordings.set(path, clip);
  }
  return clip;
}

const nearest = (notes: readonly string[], pitch: number): string =>
  notes.reduce((best, note) => (Math.abs(midi(note) - pitch) < Math.abs(midi(best) - pitch) ? note : best));

/** The sound of one event. A stroke rings until it is damped, a note as long as it is written. */
function voice(part: Part, event: Event, turn: number, cents = 0): Clip {
  const { notes, strokes = 1, tune = 0, ring, ...instrument } = INSTRUMENTS[part.instrument];
  if (event.pitch === undefined || !notes) {
    const stroke = recording(part.instrument, String(1 + (turn % strokes)));
    const clip = repitch(excerpt(stroke, 0, ring ? attack(stroke) + Math.round(ring * RATE) : stroke.left.length), tune + cents / 100);
    if (ring) fade(clip, 0, ring * 0.7);
    return clip;
  }
  const { glide = 0, attack: into = instrument.attack ?? 0, release = instrument.release ?? 0.02 } = part;
  const root = nearest(notes, event.pitch);
  const tuning = event.pitch - midi(root) + cents / 100;
  const seconds = event.steps * STEP + release;
  const source = recording(part.instrument, root);
  // A sliding note is cut first, so that it arrives at its last pitch when it ends.
  const cut = glide === 0 ? source : excerpt(source, 0, Math.round(seconds * RATE * 2 ** ((tuning + glide / 2) / 12)));
  const clip = repitch(cut, tuning, tuning + glide);
  const note = excerpt(clip, 0, Math.min(clip.left.length, Math.round(seconds * RATE)));
  fade(note, into, release);
  return note;
}

/** The part's own crescendo, as the fader sees it from the start of an event. */
function crescendo(clip: Clip, { instrument, line, rise = 0 }: Part, event: Event): void {
  if (rise === 0) return;
  const total = span({ instrument, line }) * STEP;
  const at = (seconds: number) => rise * Math.min(0, seconds / total - 1);
  const length = clip.left.length / RATE;
  const start = event.step * STEP;
  ride(clip, [[0, at(start)], [Math.min(length, total - start), at(start + length)]]);
}

export function perform(bus: Clip, score: readonly Part[] = SCORE): void {
  const random = seeded(98);
  const stray = (most: number) => (2 * random() - 1) * most;
  const turns = new Map<InstrumentName, number>();
  const hall = silence(bus.left.length);

  for (const part of score) {
    const instrument = INSTRUMENTS[part.instrument];
    const send = instrument.hall === undefined ? 0 : decibels(instrument.hall);
    for (const event of read(part)) {
      const turn = turns.get(part.instrument) ?? 0;
      turns.set(part.instrument, turn + 1);
      const at = part.at + event.step * STEP + stray(LOOSE.seconds);
      const level = decibels(part.level + instrument.level + event.accent + stray(LOOSE.db));
      const lay = (cents: number, late: number, pan: number): void => {
        const clip = voice(part, event, turn + Math.sign(pan) + 1, cents);
        crescendo(clip, part, event);
        const start = Math.round((at + late) * RATE) - (instrument.strokes ? attack(clip) : 0);
        mix(bus, clip, start, level, pan);
        if (send > 0) mix(hall, clip, start, level * send, pan);
      };
      lay(0, 0, 0);
      if (instrument.wide) {
        lay(-instrument.wide, LATE.left, -1);
        lay(instrument.wide, LATE.right, 1);
      }
    }
  }
  mix(bus, reverb(hall, HALL), 0);
}
