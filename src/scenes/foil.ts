/** Holographic foil that shines out of the dark letters. It belongs to a slower film: every picture holds for two or three frames. */
import pictures from "../tracks/foil.json" with { type: "json" };
import { mixColor } from "../engine/color.ts";
import { platform } from "../engine/platform.ts";
import { seeded } from "../engine/random.ts";
import type { Stage } from "../engine/stage.ts";
import { hold } from "../engine/track.ts";

/** A picture is a net of colours that melt into each other, `[first frame, rows]`. The track holds one digit for red, green and blue each. */
const PICTURES = Object.entries(pictures).map(([frame, rows]) => [Number(frame), rows.map((row) => row.split(" ").map(([r, g, b]) => `#${r}${r}${g}${g}${b}${b}`))] as const);
const ENDS = 413;

/** Where the net lies on the picture. */
const NET = { x: 640, y: 440, column: 13, row: 11 };
/** To the left of it the foil gets darker and runs out. */
const TAIL = { columns: 15, color: "#101a20", fades: 6 };

/** The foil is mottled: its colours change a little from one grain to the next, more so where it is bright. */
const GRAIN = { size: 4, least: 3, most: 0.2 };

/** Lights up everything that is darker than the foil. */
export function foil(stage: Stage, frame: number): void {
  if (frame < PICTURES[0][0] || frame >= ENDS) return;
  const sheet = grained(frame);
  stage.layer(({ ctx }) => {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sheet, NET.x - TAIL.columns * NET.column, NET.y, sheet.width * GRAIN.size, sheet.height * GRAIN.size);
  }, { blend: "lighten" });
}

/** The picture of a frame with one pixel for every grain. */
function grained(frame: number): HTMLCanvasElement {
  const rows = hold(PICTURES, frame).map((colors) => [...tail(colors[0]), ...colors]);
  const net = canvas(rows[0].length, rows.length);
  rows.forEach((colors, j) => colors.forEach((color, i) => {
    net.fillStyle = color;
    net.fillRect(i, j, 1, 1);
  }));
  const [width, height] = [(net.canvas.width * NET.column) / GRAIN.size, (net.canvas.height * NET.row) / GRAIN.size].map(Math.round);
  const grains = canvas(width, height);
  grains.imageSmoothingQuality = "high";
  grains.drawImage(net.canvas, 0, 0, width, height);
  const image = grains.getImageData(0, 0, width, height);
  const random = seeded(PICTURES.findLast(([from]) => from <= frame)![0]);
  for (let i = 0; i < image.data.length; i++) {
    if (i % 4 !== 3) image.data[i] += (random() + random() - 1) * (GRAIN.least + GRAIN.most * image.data[i]);
  }
  grains.putImageData(image, 0, 0);
  return grains.canvas;
}

const tail = (first: string): string[] =>
  Array.from({ length: TAIL.columns }, (_, i) => mixColor(first, TAIL.color, Math.min(1, (TAIL.columns - i) / TAIL.fades)));

const canvas = (width: number, height: number): CanvasRenderingContext2D =>
  (platform().canvas(width, height) as HTMLCanvasElement).getContext("2d")!;
