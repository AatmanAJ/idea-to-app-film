/** The running order. A film frame is a pure function of its number: scene lookup, then paint. */
import type { Stage } from "./engine/stage.ts";

export const FPS = 60;
export const FRAMES = 468;

export interface SceneModule {
  /** Paints one frame. `frame` is the absolute film frame and the only input. */
  readonly draw: (stage: Stage, frame: number) => void;
}

export interface Scene {
  readonly name: string;
  /** First frame, and the frame after the last. */
  readonly from: number;
  readonly to: number;
  readonly load: () => Promise<SceneModule>;
}

export const SCENES: readonly Scene[] = [
  { name: "question", from: 0, to: 50, load: () => import("./scenes/question.ts") },
  { name: "prompt", from: 50, to: 123, load: () => import("./scenes/prompt.ts") },
  { name: "press", from: 123, to: 179, load: () => import("./scenes/press.ts") },
  { name: "phone", from: 179, to: 279, load: () => import("./scenes/phone.ts") },
  { name: "ready", from: 279, to: 319, load: () => import("./scenes/ready.ts") },
  { name: "logo", from: 319, to: 468, load: () => import("./scenes/logo.ts") },
];

export const sceneAt = (frame: number): Scene => {
  const scene = SCENES.find((s) => frame >= s.from && frame < s.to);
  if (!scene) throw new RangeError(`frame ${frame} is outside the film (0-${FRAMES - 1})`);
  return scene;
};

/** Loads the scenes that hold `frames` (all of them by default) and returns the frame painter. */
export async function openFilm(frames?: readonly number[]): Promise<(stage: Stage, frame: number) => void> {
  const wanted = frames ? new Set(frames.map(sceneAt)) : new Set(SCENES);
  const loaded = new Map(await Promise.all([...wanted].map(async (s) => [s, await s.load()] as const)));
  return (stage, frame) => {
    const scene = loaded.get(sceneAt(frame));
    if (!scene) throw new Error(`the scene for frame ${frame} was not loaded`);
    stage.background("#000000");
    scene.draw(stage, frame);
  };
}
