/** Node-only plumbing: a Skia-backed canvas, and fonts from disk. */
import { readFileSync } from "node:fs";
import { createCanvas, Path2D as SkiaPath, type Canvas } from "@napi-rs/canvas";
import { installPlatform } from "./platform.ts";
import { HEIGHT, Stage, WIDTH } from "./stage.ts";
import { FONT_FILES, registerFont, type FontName } from "./type.ts";

const asset = (path: string): Buffer => readFileSync(new URL(`../../assets/${path}`, import.meta.url));

/** Everything a scene may ask for. Call it once per process or worker, before the first frame. */
export function loadAssets(): void {
  installPlatform({
    canvas: (width, height) => createCanvas(width, height) as unknown as HTMLCanvasElement,
    path: (data) => new SkiaPath(data) as unknown as Path2D,
  });
  for (const [name, file] of Object.entries(FONT_FILES)) {
    const bytes = asset(`fonts/${file}`);
    registerFont(name as FontName, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer);
  }
}

/** A stage in film coordinates (1920x1080), rasterised at `scale`. */
export function openStage(scale = 1): { canvas: Canvas; stage: Stage } {
  const canvas = createCanvas(Math.round(WIDTH * scale), Math.round(HEIGHT * scale));
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  return { canvas, stage: new Stage(ctx as unknown as CanvasRenderingContext2D) };
}
