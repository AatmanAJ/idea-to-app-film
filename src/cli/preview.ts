/** Paints the picture at the top of the README, straight from the code: `npm run preview` -> docs/preview.png */
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { loadAssets, openStage } from "../engine/node.ts";
import { openFilm } from "../film.ts";

const FRAMES = [40, 112, 146, 200, 224, 262, 306, 384, 428];
const COLUMNS = 3;
const [WIDTH, HEIGHT, GAP] = [640, 360, 8];

loadAssets();
const paint = await openFilm(FRAMES);
const rows = Math.ceil(FRAMES.length / COLUMNS);
const sheet = createCanvas(COLUMNS * (WIDTH + GAP) - GAP, rows * (HEIGHT + GAP) - GAP);
const ctx = sheet.getContext("2d");
// Painted at full HD and scaled down once, so that thin lines stay thin.
const { canvas, stage } = openStage(1);
ctx.imageSmoothingQuality = "high";
FRAMES.forEach((frame, i) => {
  paint(stage, frame);
  ctx.drawImage(canvas, (i % COLUMNS) * (WIDTH + GAP), Math.floor(i / COLUMNS) * (HEIGHT + GAP), WIDTH, HEIGHT);
});
mkdirSync("docs", { recursive: true });
writeFileSync("docs/preview.png", await sheet.encode("png"));
