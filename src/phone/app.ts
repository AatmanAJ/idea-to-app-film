/** The finished app on the phone's glass, in the pixels of the film, where everything lies when it has come to rest. */
import trackData from "../tracks/ready.json" with { type: "json" };
import { colorAt, mixColor, withAlpha } from "../engine/color.ts";
import { clamp, progress } from "../engine/ease.ts";
import { HEIGHT, type Gradient, type Stage, type TextStyle } from "../engine/stage.ts";
import { sample, Tracks, type Keys } from "../engine/track.ts";
import { glow } from "../scenes/light.ts";
import { heartbeat, ring } from "./screen.ts";

const tracks = new Tracks(trackData);

const LEFT = 508;
const RIGHT = 1412;

/** The words come out of the dark, and a moment later the red lights go on. */
const APPEAR: Keys = [[279.4, 0], [280, 0.1], [281, 0.36], [282, 0.47], [283, 0.62], [284, 0.8], [285, 0.94], [286, 1]];
const LIT: Keys = [[281, 0], [282, 0.03], [283, 0.15], [284, 0.33], [285, 0.57], [286, 0.77], [287, 0.88], [288, 0.93], [289, 0.97], [290, 1]];

/** Paints everything at a moment of the film. The origin of the picture is the phone's place at rest, moved by `phone`. */
export function finishedApp(stage: Stage, time: number, phone: number): void {
  const at = (channel: string, draw: () => void): void => stage.at(0, tracks.at(channel, time) - phone, 1, draw);
  const lit = sample(LIT, time);
  const appear = sample(APPEAR, time);
  stage.at(0, -phone, 1, () => glass(stage));
  tiles(stage, time);
  at("card", () => {
    glowOf(stage, lit);
    card(stage, time, lit);
  });
  at("app", () => {
    status(stage, appear);
    notice(stage, time, lit);
  });
  at("pulse", () => pulse(stage, time));
  at("app", () => {
    headings(stage, time, appear, lit);
    stage.layer((above) => gauge(above, time, appear), { blur: 0.8 });
  });
  at("note", () => note(stage, time));
  at("badge", () => badge(stage, time));
  for (const line of LINES) arriving(stage, line, time);
  chevron(stage);
}

/** Dark glass, a breath lighter in the upper left. */
function glass({ ctx }: Stage): void {
  const shade = ctx.createLinearGradient(LEFT, 0, RIGHT, 0);
  shade.addColorStop(0, "#2e2a28");
  shade.addColorStop(0.5, "#302928");
  shade.addColorStop(1, "#2b2526");
  ctx.fillStyle = shade;
  ctx.fillRect(LEFT, 0, RIGHT - LEFT, HEIGHT);
}

const NOTICE = { x: 559.4, y: 488.4, width: 801.2, height: 111, radius: 55 };
const CARD = { x: 558.5, y: 773.5, width: 801.8, height: 489, radius: 54 };

/** The red light that the card and the notice throw on the glass. */
function glowOf(stage: Stage, lit: number): void {
  if (lit <= 0) return;
  stage.layer((above) => above.pill(CARD.x + 60, CARD.y, CARD.width - 100, CARD.height, CARD.radius, "#ff0430"), { blur: 120, alpha: 0.42 * lit });
  stage.layer((above) => above.pill(CARD.x, CARD.y, CARD.width, CARD.height, CARD.radius, "#ff0a48"), { blur: 14, alpha: 0.28 * lit });
  stage.faded(lit, () => {
    glow(stage, 900, 1000, 760, 330, "#320009");
    glow(stage, 900, 545, 330, 70, "#2d0912");
  });
}

function card(stage: Stage, time: number, lit: number): void {
  const appear = progress(time, 280.5, 283);
  const inset = tracks.at("card.inset", time);
  const { ctx } = stage;
  const fill = ctx.createRadialGradient(800, 1040, 0, 800, 1040, 640);
  const shade = (color: string): string => withAlpha(mixColor("#382d2a", color, lit), appear);
  fill.addColorStop(0, shade("#fb1c66"));
  fill.addColorStop(0.45, shade("#f6125d"));
  fill.addColorStop(1, shade("#ef0c50"));
  stage.pill(CARD.x + inset, CARD.y, CARD.width - inset * 2, CARD.height, CARD.radius, fill);
  // The words on its left light it up.
  stage.faded(progress(time, 288, 300), () => glow(stage, 740, 970, 175, 110, "#07230f"));
}

function status(stage: Stage, appear: number): void {
  const color = "#f5dae5";
  stage.text("9:41", 580.3, 440.9, { font: "appBold", size: 36.15, color: "#f8e3ec", alpha: appear });
  for (let bar = 0; bar < 4; bar++) stage.pill(1204.8 + bar * 11.95, 431.3 - bar * 6.8, 8.1, 9 + bar * 6.8, 4, color, appear);
  stage.pill(1268.3, 414.2, 55.8, 27.4, 6.5, color, appear);
  stage.pill(1327.2, 421.8, 4.6, 12.6, 2.3, color, appear * 0.6);
}

/** First it is a dull red bar; then it turns into clear glass with a glow round its edge. */
const BAR = [[280, "#40292d"], [281, "#4b2a2f"], [282, "#54272f"], [283, "#58262d"], [284, "#5a242c"]] as const;

function notice(stage: Stage, time: number, lit: number): void {
  const { x, y, width, height, radius } = NOTICE;
  const clear = progress(time, 284, 286.6);
  stage.pill(x, y, width, height, radius, colorAt(BAR, time), progress(time, 279.2, 280) * (1 - clear));
  if (clear <= 0) return;
  // The glow lies outside the glass only.
  stage.layer((above) => {
    above.layer((deeper) => deeper.pill(x, y, width, height, radius, "#ff2846"), { blur: 11, alpha: 0.3 });
    above.layer((deeper) => deeper.pillOutline(x - 1.5, y - 1.5, width + 3, height + 3, radius + 1.5, 3, "#ff2846"), { blur: 1.6, alpha: 0.12 });
    above.layer((deeper) => deeper.pill(x, y, width, height, radius, "#000000"), { blur: 0.8, blend: "destination-out" });
  }, { alpha: clear * Math.max(lit, 0.6) });
}

function pulse(stage: Stage, time: number): void {
  stage.faded(progress(time, 282, 286.2), () => {
    stage.layer((above) => heartbeat(above, 1233, 544.9, "#ff1432", 2.54), { blur: 6, alpha: 0.35 });
    stage.layer((above) => heartbeat(above, 1233, 544.9, "#fb1838", 2.54, 5.6), { blur: 0.9 });
  });
}

const TODAY = [[284, "#fff0f6"], [302, "#ffe2ec"], [306, "#fdd2de"], [312, "#fccddb"]] as const;
const TODAY_LOW = [[284, "#ffdce9"], [302, "#fecfdd"], [306, "#ffc2d2"], [312, "#ffbecf"]] as const;

function headings(stage: Stage, time: number, appear: number, lit: number): void {
  const heading: Gradient = { from: [560, 655], to: [660, 760], stops: [[0, colorAt(TODAY, time)], [1, colorAt(TODAY_LOW, time)]] };
  glowing(stage, "Today", 554, 728.2, { font: "appBold", size: 100.83, color: heading, alpha: appear }, [["#ff9ab0", 16, 0.12]]);
  stage.layer((above) => {
    glowing(above, "1,540", 602.3, 1017, { font: "appBold", size: 111.65, color: "#fef8fc", alpha: appear }, [["#ffb4c8", 5, 0.4 + 0.3 * lit], ["#ff8cab", 30, lit], ["#ff8cab", 30, 0.8 * lit]]);
  }, { blur: 0.9 });
}

const RING = { x: 1178.2, y: 995.3, radius: 118.1, thickness: 27.2 };

function gauge(stage: Stage, time: number, appear: number): void {
  const { x, y, radius, thickness } = RING;
  const part = tracks.at("ring.part", time);
  stage.faded(progress(time, 279.4, 285.5), () => ring(stage, x, y, radius, thickness, 0, "#ffffff", "#b7123a"));
  if (part <= 0) return;
  const bright = clamp(appear * 1.05);
  stage.layer((above) => ring(above, x, y, radius, thickness, part, "#ffb9cb", "rgba(0, 0, 0, 0)"), { blur: 16, alpha: 0.85 * bright });
  stage.faded(bright, () => ring(stage, x, y, radius, thickness, part, "#fdf3fa", "rgba(0, 0, 0, 0)"));
}

function note(stage: Stage, time: number): void {
  const appear = progress(time, 284.6, 290.2);
  glowing(stage, "Your app is ready!", 673.55, 561.6, { font: "appBold", size: 48.36, color: "#ffe9f1", alpha: appear }, [["#ff9fb0", 7, 0.35], ["#ffbcc4", 24, 0.6]]);
}

const BADGE = [[293, "#f0183e"], [294.5, "#fb3e54"], [311, "#fa3d53"], [313, "#f82c47"], [315, "#f72242"]] as const;

function badge(stage: Stage, time: number): void {
  stage.faded(progress(time, 286.6, 293.7), () => {
    stage.pill(590.9, 510, 60.4, 60.4, 30.2, colorAt(BADGE, time));
    const { ctx } = stage;
    ctx.beginPath();
    for (const [x, y] of [[606.7, 540.6], [616.2, 550.1], [635.7, 529.6]]) ctx.lineTo(x, y);
    ctx.strokeStyle = "#fbf5f9";
    ctx.lineWidth = 6.4;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.stroke();
  });
}

/** Paints a word with soft light round it: `[colour, blur, strength]` for every glow. */
function glowing(stage: Stage, text: string, x: number, y: number, style: TextStyle, glows: ReadonlyArray<readonly [string, number, number]>): void {
  if (style.alpha === 0) return;
  for (const [color, blur, alpha] of glows) stage.layer((above) => above.text(text, x, y, { ...style, color }), { blur, alpha });
  stage.text(text, x, y, style);
}

/** A line whose letters arrive one after the other, `step` frames apart, from the right or from below. */
interface Line {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly style: TextStyle;
  readonly start: number;
  readonly step: number;
  readonly from: "right" | "below";
  /** Whether it lights up the card round it. */
  readonly glows?: boolean;
}

const LINES: readonly Line[] = [
  { text: "Calories", x: 606.7, y: 870.8, style: { font: "appBold", size: 45.4, color: "#fffafd" }, start: 281.18, step: 2.689, from: "right", glows: true },
  { text: "of 2,000 kcal", x: 609.5, y: 1068.6, style: { font: "app", size: 37.4, color: "#ffe9f1" }, start: 280.58, step: 1.785, from: "below", glows: true },
  { text: "77%", x: 1132.6, y: 1005.5, style: { font: "appBold", size: 45, color: "#fff0f6" }, start: 283.6, step: 7.66, from: "below" },
  { text: "View full report", x: 602.5, y: 1202.5, style: { font: "appBold", size: 37.4, color: "#fffafd" }, start: 280.3, step: 1.15, from: "right" },
];

/** How far a letter still is from its place, and how much of it is to be seen, by the frames since it set out. */
const AWAY: Keys = [[-1, 54], [0, 41], [1, 31.3], [2, 25.2], [3, 21], [4, 17.2], [5, 14.2], [6, 11.75], [8, 8.05], [10, 5.35], [12, 3.4], [14, 1.95], [17, 0.5], [20, -0.15], [24, 0]];
const SEEN: Keys = [[-1, 0], [0, 0.46], [1, 0.7], [2, 0.8], [3, 0.86], [4, 0.91], [5, 0.95], [7, 1]];

function arriving(stage: Stage, { text, x, y, style, start, step, from, glows }: Line, time: number): void {
  const since = (index: number): number => time - start - index * step;
  if (since(0) < -1) return;
  const away = (index: number): number => sample(AWAY, since(index));
  const alpha = (index: number): number => sample(SEEN, since(index));
  const moving: TextStyle = { ...style, alpha, ...(from === "right" ? { slide: away } : { shift: away }) };
  stage.layer((above) => above.text(text, x, y, moving), { blur: 9, alpha: glows ? 0.8 : 0.55 });
  if (glows) stage.layer((above) => above.text(text, x, y, { ...moving, color: "#ff8cab" }), { blur: 20, alpha: 1 });
  stage.layer((above) => above.text(text, x, y, moving), { blur: 0.5 });
}

function chevron({ ctx }: Stage): void {
  ctx.beginPath();
  for (const [x, y] of [[1286, 1175], [1298, 1189], [1286, 1203]]) ctx.lineTo(x, y);
  ctx.strokeStyle = "#f4eef2";
  ctx.lineWidth = 6.5;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke();
}

const TILE = { y: 1285, height: 345, radius: 44, color: "#322f2e" };
const WALK = [0.32, 0.5, 0.56, 0.78, 0.62, 1, 0.82];

/** Two more cards wait below; they are gone before the lens is sharp. */
function tiles(stage: Stage, time: number): void {
  const RED = "#f41232";
  const label: Omit<Line, "text" | "x"> = { y: 1366, style: { font: "appBold", size: 37.4, color: "#d2d2dc" }, start: 274.6, step: 1.2, from: "below" };
  stage.pill(556, TILE.y, 396, TILE.height, TILE.radius, TILE.color);
  arriving(stage, { ...label, text: "Steps", x: 590 }, time);
  stage.text("8,240", 590, 1477, { font: "appBold", size: 82, color: RED });
  WALK.forEach((part, day) => stage.pill(590 + day * 46, 1594 - 72 * part, 36, 72 * part, 6, RED));

  stage.pill(967, TILE.y, 396, TILE.height, TILE.radius, TILE.color);
  arriving(stage, { ...label, text: "Water", x: 1008 }, time);
  stage.text("1.5 L", 1008, 1477, { font: "appBold", size: 82, color: RED });
  for (let glassful = 0; glassful < 8; glassful++) stage.pill(1010 + glassful * 40, 1524, 33, 70, 6, glassful < 6 ? RED : "#3e3b3c");
  stage.pill(1240, 1303, 90, 90, 45, "#ff1432");
  stage.pill(1267, 1343.5, 36, 9, 4.5, "#ffffff");
  stage.pill(1280.5, 1330, 9, 36, 4.5, "#ffffff");
}

/** Where the phone is, in pixels below its place at rest. */
export const phoneAt = (time: number): number => tracks.at("phone", time);
