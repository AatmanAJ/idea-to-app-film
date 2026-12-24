/** 50-122: a dark prompt bar drops in, somebody types into it, and the camera runs along the line. */
import trackData from "../tracks/prompt.json" with { type: "json" };
import { colorAt, mixColor } from "../engine/color.ts";
import { clamp, lerp } from "../engine/ease.ts";
import { rim } from "../engine/lens.ts";
import { exposed, exposuresFor } from "../engine/shutter.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { sample, Tracks, type Keys } from "../engine/track.ts";
import { glyph } from "../engine/type.ts";
import { backdrop, pictureEdge } from "./backdrop.ts";
import { glow } from "./light.ts";
import { mark, PETALS, type Petal, type PetalColors } from "./mark.ts";

const tracks = new Tracks(trackData);

/** The part of a frame's time that the shutter stays open. */
const SHUTTER = 0.6;
const DEGREES = Math.PI / 180;

export function draw(stage: Stage, frame: number): void {
  backdrop(stage, frame);
  const [opens, closes] = [frame - SHUTTER / 2, frame + SHUTTER / 2];
  const [before, after] = [placeAt(opens), placeAt(closes)];
  const distance = Math.max(Math.abs(after.y - before.y), Math.abs(after.left - before.left), Math.abs(after.pen - before.pen), Math.abs(after.logo - before.logo));
  exposed(stage, Math.max(TYPED.includes(frame) ? 16 : 8, exposuresFor(distance)), (above, time) => {
    const now = opens + (closes - opens) * time;
    const place = placeAt(now);
    bar(above, place, frame);
    if (now >= 58.7) magnifier(above, place, now);
    line(above, place, now, frame);
    logo(above, place, frame);
  }, 0.6);
  rim(stage);
  pictureEdge(stage, frame);
}

/** Everything hangs on the bar, so its height is the unit of all the rest. */
interface Place {
  /** The bar's left end, its middle line and its height. */
  readonly left: number;
  readonly y: number;
  readonly unit: number;
  /** Where the typed line starts, and the middle of the logo. */
  readonly pen: number;
  readonly logo: number;
  readonly tilt: number;
}

function placeAt(time: number): Place {
  const { left, y, height: unit, text, logo, tilt } = tracks.group("", ["left", "y", "height", "text", "logo", "tilt"], time);
  return { left, y, unit, pen: left + text * unit, logo: left + logo * unit, tilt: tilt * DEGREES };
}

/** The bar is dark glass: it shows the lamp behind the camera as gold, and something red far down on the right. */
const GLASS = "#2f2f2f";
const GOLD = {
  x: [[50, 964], [52, 930], [53, 860], [55, 739], [57, 651], [59, 601], [64, 585], [67, 607], [70, 634], [73, 655], [79, 640], [88, 520], [97, 680], [106, 745]],
  y: [[50, 350], [52, 299], [53, 212], [55, 51], [57, -46], [59, -92], [61, -66], [64, -38], [67, 5], [70, 75], [73, 149], [79, 90], [88, 60], [106, 70]],
  spread: [[50, 325], [52, 335], [53, 385], [58, 400]],
  color: [
    [50, "#c7a272"], [51, "#d1ab78"], [55, "#d1b17a"], [57, "#ddba81"], [59, "#d2ad7a"], [60, "#cda876"], [62, "#a2805b"], [64, "#7d5e44"], [67, "#513428"], [70, "#3d241b"], [73, "#2c1712"], [79, "#2c1712"],
    [82, "#26140f"], [88, "#1c0d0a"], [91, "#190908"], [97, "#0e0405"], [106, "#0a0205"], [112, "#050002"], [118, "#000000"],
  ],
} satisfies { x: Keys; y: Keys; spread: Keys; color: ReadonlyArray<readonly [number, string]> };
const RED = {
  x: [[54, 1300], [59, 1327], [61, 1395], [64, 1441], [67, 1548], [70, 1610], [73, 1682], [79, 1650], [88, 1560], [91, 1639], [97, 1768], [103, 1776], [109, 1892], [112, 2047]],
  color: [
    [52, "#000000"], [55, "#b34e45"], [57, "#b84e45"], [59, "#a93d3a"], [61, "#922c2e"], [64, "#862227"], [67, "#741620"], [70, "#6d131f"], [73, "#640f1d"], [79, "#5e0e1b"], [88, "#460a16"], [91, "#3d0713"],
    [97, "#2e0410"], [103, "#28020d"], [109, "#25000b"], [112, "#22000a"], [118, "#000000"],
  ],
} satisfies { x: Keys; color: ReadonlyArray<readonly [number, string]> };

function bar(stage: Stage, { left, y, unit }: Place, frame: number): void {
  const { ctx } = stage;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, y - unit / 2, WIDTH + unit - left, unit, unit * 0.25);
  ctx.fillStyle = GLASS;
  ctx.fill();
  ctx.clip();
  glow(stage, sample(GOLD.x, frame), sample(GOLD.y, frame), sample(GOLD.spread, frame), 450, colorAt(GOLD.color, frame));
  glow(stage, sample(RED.x, frame), HEIGHT + 420, 540, 540, colorAt(RED.color, frame));
  ctx.restore();
}

/** What is typed, letter by letter: the character, where its left side stands on the line, and how wide it is cut. In em. */
const LETTERS: ReadonlyArray<readonly [char: string, x: number, width: number]> = [
  ["B", 0.0063, 0.975], ["u", 0.5953, 1.021], ["i", 1.1252, 1.012], ["l", 1.3092, 1.029], ["d", 1.4922, 1.017], [" ", 2.07, 1],
  ["m", 2.2279, 0.999], ["e", 3.0349, 0.999], [" ", 3.574, 1],
  ["a", 3.728, 1.019], [" ", 4.253, 1],
  ["f", 4.4086, 1.011], ["i", 4.7059, 1.043], ["t", 4.8823, 0.998], ["n", 5.1736, 1.015], ["e", 5.6938, 0.993], ["s", 6.1961, 1.021], ["s", 6.65, 1.021], [" ", 7.136, 1],
  ["w", 7.2852, 0.997], ["e", 8.0009, 0.993], ["b", 8.5061, 1.012], ["s", 9.0482, 1.021], ["i", 9.5041, 1.019], ["t", 9.6792, 0.99], ["e", 9.9573, 0.993], [".", 10.4921, 0.913],
];
/** The frame in which each character is typed. */
export const TYPED: readonly number[] = [57, 59, 61, 63, 65, 66, 68, 70, 72, 73, 75, 77, 79, 81, 82, 84, 86, 88, 89, 91, 93, 95, 96, 98, 100, 102, 104];
const SIZE = 0.452;
/** The line comes in a little too large, and sits a little too low until it has its size. */
const LARGER: Keys = [[57, 1.072], [58, 1.066], [59, 1.057], [60, 1.048], [61, 1.0396], [62, 1.032], [63, 1.026], [64, 1.02], [66, 1.0113], [68, 1.005], [70, 1.0005], [72, 0.998], [75, 0.995], [80, 0.9935], [86, 0.995], [92, 0.999], [97, 1]];
const BASELINE: Keys = [[57, 0.1717], [58, 0.1707], [59, 0.1696], [60, 0.1684], [62, 0.1661], [64, 0.1643], [66, 0.1628], [68, 0.1619], [70, 0.161], [75, 0.1602], [82, 0.16], [88, 0.1605], [92, 0.1608], [122, 0.161]];
/** A character swings open like a fan from its left side, a little too far, and is at rest one frame later. */
const SWINGS = { from: 0.92, to: 1.08 };

/** The caret keeps this distance from the last letter; it stands a little further off after a "t" and the full stop, and a space takes it further still. In em. */
const CARET = { gap: 0.103, after: { t: 0.117, ".": 0.136 } as Readonly<Record<string, number>>, space: 0.289 };
/** It rests for six frames after the full stop. */
const caretShown = (frame: number): boolean => frame >= 56 && (frame < 104 || frame >= 110);

function line(stage: Stage, { pen, y, unit }: Place, time: number, frame: number): void {
  const size = SIZE * unit * sample(LARGER, frame);
  const base = y + sample(BASELINE, frame) * unit;
  const newest = TYPED.filter((typed) => typed <= frame).length - 1;
  let caret = pen + 0.018 * unit;
  LETTERS.slice(0, newest + 1).forEach(([char, x, width], index) => {
    const opened = frame > TYPED[index] ? 1 : lerp(SWINGS.from, SWINGS.to, (time - frame) / SHUTTER + 0.5);
    stage.ctx.save();
    stage.ctx.translate(pen + x * size, 0);
    stage.ctx.scale(width * opened, 1);
    stage.text(char, 0, base, { font: "typed", size, color: "#ffffff" });
    stage.ctx.restore();
    const right = char === " " ? CARET.space : glyph("typed", char).advance * width * opened + (CARET.after[char] ?? CARET.gap);
    caret = pen + (x + right) * size;
  });
  if (caretShown(frame)) stage.pill(caret, y - 0.1625 * unit, 0.0335 * unit, 0.3965 * unit, 0.002 * unit, "#fdfbfd");
}

/** The magnifying glass grows out of the bar's end and pushes the line to the right. All in heights of the bar. */
const GLASS_X: Keys = [[58, 0.02], [59, 0.077], [60, 0.12], [61, 0.157], [62, 0.19], [63, 0.223], [64, 0.247], [65, 0.27], [66, 0.29], [67, 0.306], [68, 0.317], [69, 0.33], [72, 0.353], [76, 0.366]];
const GLASS_SIZE: Keys = [[58, 0.03], [59, 0.047], [60, 0.063], [61, 0.077], [62, 0.087], [63, 0.097], [64, 0.103], [65, 0.108], [66, 0.113], [68, 0.119], [70, 0.123], [73, 0.127]];

function magnifier({ ctx }: Stage, { left, y, unit }: Place, time: number): void {
  const radius = sample(GLASS_SIZE, time) * unit;
  const stroke = radius * 0.21;
  ctx.save();
  ctx.translate(left + sample(GLASS_X, time) * unit, y - 0.026 * unit);
  ctx.strokeStyle = "#dcd5de";
  ctx.globalAlpha = lerp(0.6, 0.85, clamp((time - 59) / 6));
  ctx.lineWidth = stroke;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, radius - stroke / 2, 0, Math.PI * 2);
  ctx.moveTo((radius - stroke / 2) * Math.SQRT1_2, (radius - stroke / 2) * Math.SQRT1_2);
  ctx.lineTo(radius * 1.38, radius * 1.38);
  ctx.stroke();
  ctx.restore();
}

const PETAL_COLORS: PetalColors = { green: "#6aba0e", orange: "#ff7110", yellow: "#fdc010", blue: "#1b93fe" };
/** The same under the lamp, and how much of its light is on them. */
const LAMPLIT: PetalColors = { green: "#a0ca36", orange: "#fd9439", yellow: "#fccd33", blue: "#60aeff" };
const LIT: Keys = [[50, 1], [57, 1], [60, 0.8], [62, 0.68], [65, 0.4], [70, 0.17], [75, 0]];

function logo(stage: Stage, { logo: x, y, unit, tilt }: Place, frame: number): void {
  const side = unit * 0.5233;
  if (x < -side * 1.3) return;
  const lit = sample(LIT, frame);
  const colors = Object.fromEntries(PETALS.map((name) => [name, mixColor(PETAL_COLORS[name], LAMPLIT[name], lit)])) as Record<Petal, string>;
  stage.at(x, y - 0.0015 * unit, 1, () => mark(stage, side, tilt, colors));
}
