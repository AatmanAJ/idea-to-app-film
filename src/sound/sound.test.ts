import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { FPS, FRAMES } from "../film.ts";
import { RATE, silence } from "./clip.ts";
import { attack, loudness, repitch, scale } from "./dsp.ts";
import { EFFECTS } from "./effects.ts";
import { INSTRUMENTS } from "./instruments.ts";
import { NARRATION } from "./narration.ts";
import { RECORDINGS } from "./recordings.ts";
import { midi, read } from "./sampler.ts";
import { SCORE } from "./score.ts";

test("notes have their numbers", () => {
  assert.deepEqual(["b1", "a4", "fs5"].map(midi), [35, 69, 78]);
  assert.throws(() => midi("h2"));
});

test("a line of notes reads as steps, chords and held notes", () => {
  assert.deepEqual(read({ instrument: "pad", line: "b4 = . d5+fs5" }), [
    { step: 0, steps: 2, pitch: 71, accent: 0 },
    { step: 3, steps: 1, pitch: 74, accent: 0 },
    { step: 3, steps: 1, pitch: 78, accent: 0 },
  ]);
});

test("a line of strokes reads as accents", () => {
  assert.deepEqual(read({ instrument: "clap", line: "X.o" }).map(({ step, accent }) => [step, accent]), [[0, 3], [2, -6]]);
});

test("every part and every effect falls inside the film and has its recordings", () => {
  const end = FRAMES / FPS;
  for (const { instrument, at, line } of SCORE) {
    assert.ok(at >= 0 && at < end, `${instrument} at ${at} s`);
    assert.ok(read({ instrument, line }).length > 0, `${instrument} at ${at} s plays something`);
  }
  for (const { sound, at, length = RECORDINGS[sound].length } of EFFECTS) {
    assert.ok(at + length > 0 && at < end, `${sound} at ${at} s`);
  }
  for (const { file } of Object.values(RECORDINGS)) assert.ok(existsSync(`audio/effects/${file}`), file);
  for (const [name, { folder = name, notes, strokes = 0 }] of Object.entries(INSTRUMENTS)) {
    const files = notes ?? Array.from({ length: strokes }, (_, i) => String(i + 1));
    for (const file of files) assert.ok(existsSync(`audio/instruments/${folder}/${file}.ogg`), `${folder}/${file}`);
  }
});

test("the phrases of the narration follow one another", () => {
  /** Seconds a phrase may start before the last breath of the one in front of it is gone. */
  const breath = 0.05;
  let end = 0;
  for (const { text, take, from, to, at, tempo = 1 } of NARRATION) {
    assert.ok(existsSync(`audio/voice/${take}.mp3`), take);
    assert.ok(at >= end - breath, `"${text}" starts after the phrase before it`);
    end = at + (to - from) / tempo;
  }
  assert.ok(end < FRAMES / FPS + breath, "the last word is inside the film");
});

test("every recording is credited, and every credited one is used", () => {
  const credits = readFileSync("audio/CREDITS.md", "utf8");
  for (const file of readdirSync("audio/effects")) assert.ok(credits.includes(`effects/${file}`), file);
  for (const [, file] of credits.matchAll(/`effects\/([^`]+)`/g)) assert.ok(existsSync(`audio/effects/${file}`), file);
  for (const name of readdirSync("audio/instruments")) assert.match(credits, new RegExp(`\\b${name}\``), name);
});

test("a tone an octave up takes half the time, and one that slides arrives", () => {
  const tone = silence(RATE);
  for (let i = 0; i < RATE; i++) tone.left[i] = tone.right[i] = Math.sin((2 * Math.PI * 100 * i) / RATE);
  assert.ok(Math.abs(repitch(tone, 12).left.length - RATE / 2) < 3);
  const slid = repitch(tone, 0, -12).left;
  const crossings = (x: Float32Array) => x.reduce((n, v, i) => n + Number(i > 0 && v >= 0 && x[i - 1] < 0), 0);
  assert.ok(Math.abs(crossings(slid.subarray(0, 4800)) - 10) <= 1);
  assert.ok(Math.abs(crossings(slid.subarray(slid.length - 4800)) - 5) <= 1);
});

test("loudness follows the level", () => {
  const tone = silence(RATE);
  for (let i = 0; i < RATE; i++) tone.left[i] = tone.right[i] = Math.sin((2 * Math.PI * 997 * i) / RATE);
  assert.ok(Math.abs(loudness(tone)) < 0.1, "a full-scale 1 kHz tone on both channels is 0 LUFS");
  scale(tone, 0.1);
  assert.ok(Math.abs(loudness(tone) + 20) < 0.1);
  assert.ok(attack(tone) < 10);
});
