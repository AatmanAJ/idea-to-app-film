/** The three stems: narration, music and effects, each rendered onto its own film-length clip. */
import { attack, bell, compress, deess, duck, fade, highpass, limit, lowpass, mix, peak, repitch, reverb, reverse, ride, scale, soften, swell, type Room } from "./dsp.ts";
import { decibels, decode, FILM_SAMPLES, RATE, silence, type Clip } from "./clip.ts";
import { EFFECTS, type Effect } from "./effects.ts";
import { CONSONANTS, NARRATION, VOICE_FADER } from "./narration.ts";
import { RECORDINGS, type Recording } from "./recordings.ts";
import { perform } from "./sampler.ts";
import { FADER } from "./score.ts";

/** Kept before a take so its attack is never clipped. */
const PRE_ROLL = 0.004;
/** The effects share a small, dark room, so that they were all recorded in one place. */
const ROOM: Room = { seconds: 0.5, damping: 6000 };
const ROOM_LEVEL = -16;

function take({ sound, take: index = 0, length }: Effect): Clip {
  const recording: Recording = RECORDINGS[sound];
  const seconds = length ?? recording.length;
  const from = Math.max(0, recording.takes[index % recording.takes.length] - PRE_ROLL);
  const clip = decode(`audio/effects/${recording.file}`, { from, to: from + seconds + PRE_ROLL });
  if (recording.reversed) reverse(clip);
  if (recording.highpass) highpass(clip, recording.highpass);
  if (recording.lowpass) lowpass(clip, recording.lowpass);
  fade(clip, recording.fadeIn ?? 0.002, Math.min(recording.fadeOut ?? 1, seconds / 3));
  return clip;
}

/** The sample of a clip that lands on the cue. */
const LANDING: Readonly<Record<NonNullable<Recording["align"]>, (clip: Clip) => number>> = {
  attack,
  swell,
  start: () => 0,
  end: (clip) => clip.left.length,
};

export function effectsBus(): Clip {
  const bus = silence(FILM_SAMPLES);
  for (const effect of EFFECTS) {
    const { sound, at, level, pitch = 0, to = pitch, pan = 0 } = effect;
    const { align = "attack" }: Recording = RECORDINGS[sound];
    const clip = repitch(take(effect), pitch, to);
    mix(bus, clip, Math.round(at * RATE) - LANDING[align](clip), decibels(level) / peak(clip), pan);
  }
  mix(bus, reverb(bus, ROOM), 0, decibels(ROOM_LEVEL));
  return bus;
}

/** The voice, close to the microphone and in the middle, evened out so that every word is heard. */
export function narrationBus(): Clip {
  const bus = silence(FILM_SAMPLES);
  for (const { take, from, to, at, tempo = 1, level = 0, tone = [] } of NARRATION) {
    const clip = decode(`audio/voice/${take}.mp3`, { from, to, filter: tempo === 1 ? undefined : `atempo=${tempo}` });
    for (const [hz, db, width] of tone) bell(clip, hz, db, width);
    fade(clip, 0.005, 0.03);
    mix(bus, clip, Math.round(at * RATE), decibels(level));
  }
  highpass(bus, 80);
  bell(bus, 330, 6, 0.7);
  bell(bus, 12000, 8, 1.2);
  compress(bus, { threshold: -30, ratio: 4, attack: 0.004, release: 0.09, gain: 0 });
  deess(bus, 4000, { threshold: -42, ratio: 4, attack: 0.001, release: 0.05, gain: 0 });
  ride(bus, VOICE_FADER);
  for (const consonant of CONSONANTS) soften(bus, consonant);
  scale(bus, 1 / peak(bus));
  limit(bus, decibels(-8));
  return bus;
}

/** The score, or `track` in its place: a finished piece of music that starts with the film. */
export function musicBus(narration: Clip, track?: string): Clip {
  const bus = silence(FILM_SAMPLES);
  if (track) mix(bus, decode(track), 0);
  else perform(bus);
  ride(bus, FADER);
  duck(bus, narration, { depth: 1.5, threshold: decibels(-36), attack: 0.06, release: 0.3 });
  return bus;
}
