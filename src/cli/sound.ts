/** Mixes the soundtrack from the recordings in `audio/`: `npm run sound [-- --music track.mp3 --stems --out out/audio]` */
import { mkdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { decibels, FILM_SAMPLES, silence, writeWav, type Clip } from "../sound/clip.ts";
import { effectsBus, musicBus, narrationBus } from "../sound/buses.ts";
import { fade, limit, loudness, mix, peak, scale } from "../sound/dsp.ts";

/** A short, dense film: a little louder than the web's -14. The ceiling leaves headroom for what AAC adds. */
const TARGET_LUFS = -11.6;
const CEILING_DB = -2;

/** Loudness of the voice and the band before mastering, in LUFS. The effects carry their own levels. */
const NARRATION_LUFS = -11.8;
const MUSIC_LUFS = -17.5;

const { values } = parseArgs({
  options: {
    out: { type: "string", default: "out/audio" },
    music: { type: "string" },
    stems: { type: "boolean", default: false },
  },
});
mkdirSync(values.out, { recursive: true });

const narration = narrationBus();
const music = musicBus(narration, values.music);
const effects = effectsBus();
level(narration, NARRATION_LUFS);
level(music, MUSIC_LUFS);

const master = silence(FILM_SAMPLES);
for (const stem of [narration, music, effects]) mix(master, stem, 0);
// The limiter takes a little loudness away each time, so close in on the target.
for (let pass = 0; pass < 4; pass++) {
  level(master, TARGET_LUFS);
  limit(master, decibels(CEILING_DB));
}
fade(master, 0, 0.005);

const stems = { narration, music, effects };
writeWav(`${values.out}/soundtrack.wav`, master);
if (values.stems) for (const [name, stem] of Object.entries(stems)) writeWav(`${values.out}/${name}.wav`, stem);
for (const [name, clip] of Object.entries({ ...stems, master })) {
  console.log(`${name.padEnd(9)} ${loudness(clip).toFixed(1)} LUFS, peak ${(20 * Math.log10(peak(clip))).toFixed(1)} dBFS`);
}

function level(clip: Clip, lufs: number): void {
  scale(clip, decibels(lufs - loudness(clip)));
}
