/**
 * What the phone shows while it turns round: four small app screens on dark glass, each busy building itself.
 *
 * All four share one layout, 390 units wide with a margin of 24. Its origin is the top left corner of the first card,
 * so the header has negative heights.
 */
import { easeOut, progress, type Ease } from "../engine/ease.ts";
import type { Stage, TextStyle } from "../engine/stage.ts";
import { sample, type Keys } from "../engine/track.ts";

/** Size of the glass in the units of this file; the phone maps it onto its front. */
export const GLASS_WIDTH = 817;
export const GLASS_HEIGHT = 1720;

const LIME = "#d8ff63";
const LIME_TRACK = "#b9ea2c";
const PERIWINKLE = "#c4cefe";
const VIOLET = "#a5b0ff";
const ORANGE = "#ffa36e";
const DARK = "#35322c";
const OLIVE = "#46521a";
const RUST = "#8a3a0a";
const WHITE = "#ffffff";
const GREY = "#97918e";
const FAINT = "#575150";
const PANEL = "#3b3635";

/** Black on black: the island and the lens in it only show while light falls on them. */
const ISLAND: Keys = [[252, 0], [256, 0.2], [260, 0.5], [262, 0.75], [264, 1], [266, 0.85], [268, 0.6], [270, 0.32], [272, 0.2], [276, 0.1]];
const LENS: Keys = [[252, 0], [256, 0.2], [260, 0.45], [276, 0.5]];

/** Width of the cards. */
const CARD = 342;
const RIGHT = 329;

/** Paints the glass as it looks at a film frame. */
export function drawScreen(stage: Stage, frame: number): void {
  const { ctx } = stage;
  const backdrop = ctx.createLinearGradient(0, 0, 0, GLASS_HEIGHT);
  backdrop.addColorStop(0, "#433d38");
  backdrop.addColorStop(0.5, "#39322f");
  backdrop.addColorStop(1, "#302a29");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, GLASS_WIDTH, GLASS_HEIGHT);
  ctx.fillStyle = "#000000";
  stage.faded(0.12 * progress(frame, 268, 276), () => ctx.fillRect(0, 0, GLASS_WIDTH, GLASS_HEIGHT));

  stage.at(107.5, 268, 0.677, () => steps(stage, frame));
  stage.at(428, 268, 0.835, () => workout(stage, frame));
  stage.at(106, 925.5, 0.62, () => today(stage, frame));
  stage.at(412.5, 1009, 0.817, () => calories(stage, frame));

  stage.pill(300, 60, 219, 68, 34, "#5c524d", sample(ISLAND, frame));
  stage.pill(464, 81, 26, 26, 13, "#4c4c70", sample(LENS, frame));
}

function calories(stage: Stage, frame: number): void {
  panel(stage, -244);
  logo(stage, "Appy Pie", "01 / 03", LIME);
  title(stage, "Creating a", "calorie counter", LIME);
  stage.pill(0, 0, CARD, 286, 24, LIME);
  ring(stage, 171, 137, 96, 18, share(frame), DARK, LIME_TRACK);
  write(stage, "1,540", 171, 146, 48, DARK, { align: "center" });
  write(stage, "of 2,000 kcal", 171, 176, 15.3, OLIVE, { align: "center", font: "app" });
  tasks(stage, 0, LIME, frame);
  building(stage, 7.5 + (frame - 248) * 0.6, LIME);
}

function workout(stage: Stage, frame: number): void {
  panel(stage, -244);
  logo(stage, "Appy Pie", "02 / 03", ORANGE);
  title(stage, "Building your", "workout plan", ORANGE);
  stage.pill(0, 0, CARD, 286, 24, ORANGE);
  dumbbell(stage, 171, 130);
  write(stage, "Full body", 78, 251.5, 18, RUST);
  write(stage, "/", 185, 251.5, 18, RUST, { align: "center" });
  write(stage, "30 min", 264, 251.5, 18, RUST, { align: "right" });
  tasks(stage, 1, ORANGE, frame);
  building(stage, 39.5 + (frame - 248) * 0.66, ORANGE);
}

function steps(stage: Stage, frame: number): void {
  panel(stage, -244);
  logo(stage, "Appy Pie", "03 / 03", VIOLET);
  title(stage, "Setting up", "step tracking", VIOLET);
  stage.pill(0, 0, CARD, 286, 24, PERIWINKLE);
  write(stage, "8,240", 33, 78, 45, DARK);
  write(stage, "steps", 168, 77, 17, "#6d77b8", { font: "app" });
  WEEK.forEach((_, day) => {
    const x = 32.5 + day * 42.1;
    stage.pill(x, 111.5, 24.6, 113.5, 12.3, "#aab6fa");
    const height = Math.max(8, 113.5 * walked(day, frame));
    stage.pill(x, 225 - height, 24.6, height, Math.min(12.3, height / 2), DARK);
    write(stage, "MTWTFSS"[day], x + 12.3, 254, 13, "#565f96", { align: "center" });
  });
  tasks(stage, 2, VIOLET, frame);
  building(stage, 74 + (frame - 248) * 0.6, VIOLET);
}

/** The finished app: everything the other three are building. */
function today(stage: Stage, frame: number): void {
  panel(stage, -198);
  heartbeat(stage, 0, -114, LIME);
  write(stage, "Pulse", 40, -106, 21, WHITE);
  stage.pill(214.5, -131, 127.5, 32, 16, LIME);
  write(stage, "App ready", 278, -110, 15, OLIVE, { align: "center" });
  write(stage, "Today", 2, -28, 47, WHITE);

  stage.pill(0, 0, CARD, 198, 24, LIME);
  write(stage, "Calories", 25, 50, 20, OLIVE);
  write(stage, "1,540", 25, 113, 44, DARK);
  write(stage, "of 2,000 kcal", 25, 139.5, 15.3, OLIVE, { font: "app" });
  ring(stage, 263.7, 98.4, 48, 10, share(frame), DARK, LIME_TRACK);
  write(stage, "77%", 263.7, 105, 20, OLIVE, { align: "center" });

  stage.pill(0, 218.5, CARD, 161, 24, "#443f43");
  write(stage, "Steps", 23, 260, 19, WHITE);
  write(stage, "8,240", 23, 322.6, 38, VIOLET);
  write(stage, "This week", 24, 349, 14, GREY, { font: "app" });
  WEEK.forEach((_, day) => {
    const x = 189.5 + day * 19;
    stage.pill(x, 259, 13, 85, 5, "#534e53");
    const height = Math.max(4, 85 * walked(day, frame));
    stage.pill(x, 344 - height, 13, height, Math.min(5, height / 2), VIOLET);
  });

  stage.pill(0, 392.7, CARD, 134, 24, ORANGE);
  write(stage, "Full body", 23, 445, 27.5, RUST);
  write(stage, "30 min workout", 24, 484.7, 16.5, RUST, { font: "app" });
  stage.pill(254, 430.7, 58, 58, 29, DARK);
  const { ctx } = stage;
  ctx.beginPath();
  for (const [x, y] of [[276.5, 449], [293, 459.7], [276.5, 470.4]]) ctx.lineTo(x, y);
  ctx.closePath();
  stroke(ctx, WHITE, 4);

  write(stage, "Today", 20, 576, 15, LIME);
  write(stage, "Workouts", 170, 576, 15.3, GREY, { align: "center", font: "app" });
  write(stage, "Profile", 323, 576, 15.2, GREY, { align: "right", font: "app" });
}

/** How far a day's bar has grown, each day a little after the one before it, and where it stops. */
const WEEK = [0.36, 0.61, 0.43, 0.78, 0.55, 0.92, 0.69];
const settle: Ease = (t) => 1 - (1 - t) ** 1.6;
const walked = (day: number, frame: number): number => WEEK[day] * settle(progress(frame, 240 + day * 1.6, 259 + day * 2.2));

/** The part of the day's calories that the rings have counted. */
const share = (frame: number): number => 0.77 * easeOut(progress(frame, 238, 282));

function panel(stage: Stage, top: number): void {
  stage.pill(-24, top, 390, 844, 4, PANEL);
  write(stage, "9:41", 10, top + 44.5, 15, WHITE);
  for (let bar = 0; bar < 4; bar++) stage.pill(275 + bar * 5.4, top + 41 - bar * 3 + 2.5, 3.6, 3 + bar * 3, 1, WHITE);
  stage.pill(301, top + 32, 25, 12, 4, WHITE);
  stage.pill(327.5, top + 36, 1.8, 4, 0.9, WHITE);
  stage.pill(105.5, top + 819.5, 131, 5, 2.5, WHITE);
}

function logo(stage: Stage, name: string, count: string, color: string): void {
  heartbeat(stage, 0, -156, color);
  write(stage, name, 39.5, -149, 20.6, WHITE);
  write(stage, count, RIGHT, -149.5, 14, GREY, { align: "right" });
}

function title(stage: Stage, first: string, second: string, color: string): void {
  write(stage, first, 2, -77.5, 38.6, WHITE);
  write(stage, second, 1, -35, 38.6, color);
}

/** The three things being built, up to the one at work now. */
function tasks(stage: Stage, active: number, color: string, frame: number): void {
  ["Calorie counter", "Workout plan", "Step tracker"].forEach((name, i) => {
    const y = 338 + i * 44;
    if (i < active) {
      stage.pill(4, y - 11, 22, 22, 11, LIME);
      const { ctx } = stage;
      ctx.beginPath();
      for (const [dx, dy] of [[-4.6, 0.4], [-1.4, 3.6], [4.8, -3.2]]) ctx.lineTo(15 + dx, y + dy);
      stroke(ctx, DARK, 2.6);
    } else if (i === active) {
      const turn = progress(frame, 243, 283);
      arc(stage, 15, y, 9.5, -1.1, -1.1 + 5.6 * turn + 0.2, color, 3);
    } else arc(stage, 15, y, 9.5, 0, Math.PI * 2, FAINT, 1.8);
    write(stage, name, 38, y + 6.3, 18.6, i > active ? GREY : i === active ? WHITE : "#d9d4d1", { font: i === active ? "appBold" : "app" });
  });
}

function building(stage: Stage, percent: number, color: string): void {
  write(stage, "Building your app", 0, 495, 15.7, WHITE);
  write(stage, `${Math.floor(percent)}%`, RIGHT, 495, 15.7, color, { align: "right" });
  stage.pill(0, 515, CARD, 8, 4, FAINT);
  stage.pill(0, 515, CARD * (percent / 100), 8, 4, color);
}

const write = (stage: Stage, text: string, x: number, y: number, size: number, color: string, style: Partial<TextStyle> = {}): number =>
  stage.text(text, x, y, { font: "appBold", size, color, ...style });

function stroke(ctx: CanvasRenderingContext2D, color: string, thickness: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke();
}

function arc({ ctx }: Stage, x: number, y: number, radius: number, from: number, to: number, color: string, thickness: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, from, to);
  stroke(ctx, color, thickness);
}

/** A gauge that fills clockwise from the top. */
export function ring(stage: Stage, x: number, y: number, radius: number, thickness: number, part: number, color: string, track: string): void {
  arc(stage, x, y, radius, 0, Math.PI * 2, track, thickness);
  if (part > 0) arc(stage, x, y, radius, -Math.PI / 2, (part * 2 - 0.5) * Math.PI, color, thickness);
}

/** One beat of a heart monitor, 32 wide, its middle at `y`. */
export function heartbeat({ ctx }: Stage, x: number, y: number, color: string, scale = 1, thickness = 2.9 * scale): void {
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0.5], [8, 0.5], [12.4, -9.4], [18, 9.6], [22.4, -4.2], [25, 0.5], [31, 0.5]]) ctx.lineTo(x + dx * scale, y + dy * scale);
  stroke(ctx, color, thickness);
}

function dumbbell({ ctx }: Stage, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.575);
  const line = (x0: number, y0: number, x1: number, y1: number, thickness: number): void => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    stroke(ctx, DARK, thickness);
  };
  line(-101, 0, 101, 0, 17);
  for (const side of [-1, 1]) {
    line(side * 64, -52, side * 64, 52, 27);
    line(side * 101, -28.5, side * 101, 28.5, 20);
  }
  ctx.restore();
}
