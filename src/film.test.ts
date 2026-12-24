import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { loadAssets, openStage } from "./engine/node.ts";
import { FRAMES, openFilm, sceneAt, SCENES } from "./film.ts";

test("scenes cover the film without gaps or overlaps", () => {
  let end = 0;
  for (const scene of SCENES) {
    assert.equal(scene.from, end, `${scene.name} starts where the scene before it ends`);
    end = scene.to;
  }
  assert.equal(end, FRAMES);
  assert.throws(() => sceneAt(FRAMES), RangeError);
});

test("a frame depends on nothing but its number", async () => {
  loadAssets();
  const paint = await openFilm();
  const digest = (frames: readonly number[]): Map<number, string> => {
    const { canvas, stage } = openStage(0.25);
    return new Map(
      frames.map((frame) => {
        paint(stage, frame);
        return [frame, createHash("sha256").update(canvas.data()).digest("hex")];
      }),
    );
  };
  // The middle of every scene, painted forwards on one canvas and backwards on another.
  const frames = SCENES.map((scene) => Math.floor((scene.from + scene.to) / 2));
  const forwards = digest(frames);
  const backwards = digest(frames.toReversed());
  for (const frame of frames) assert.equal(forwards.get(frame), backwards.get(frame), `frame ${frame}`);
  assert.equal(new Set(forwards.values()).size, frames.length, "every scene looks different");
});
