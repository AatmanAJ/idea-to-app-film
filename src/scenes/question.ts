/** 0-49: "Got an idea ?". Each word flies up into the line, every one with its own light. */
import colors from "../tracks/question-colors.json" with { type: "json" };
import trackData from "../tracks/question.json" with { type: "json" };
import { colorAt } from "../engine/color.ts";
import { exposed, exposuresFor } from "../engine/shutter.ts";
import type { Stage } from "../engine/stage.ts";
import { sample, Tracks, type Keys } from "../engine/track.ts";
import { measure } from "../engine/type.ts";
import { backdrop } from "./backdrop.ts";
import { blossom, snowflake, sparkle } from "./symbols.ts";

const tracks = new Tracks(trackData);

/** The part of a frame's time that the shutter stays open. */
const SHUTTER = 0.62;
const DEGREES = Math.PI / 180;

type Name = keyof typeof colors;
const WORDS: ReadonlyArray<{ name: Name; text: string; tracking: number }> = [
  { name: "got", text: "Got", tracking: -0.034 },
  { name: "an", text: "an", tracking: -0.034 },
  { name: "idea", text: "idea", tracking: -0.032 },
  { name: "mark", text: "?", tracking: 0 },
];

/** A word is a little out of focus when it comes in: the blur by its age. The very first one more so. */
const FOCUS: Keys = [[0, 4], [1, 1.6], [4, 1.1], [9, 0.6]];
const FIRST_FOCUS: Keys = [[0, 10], [1, 4], [2, 2.2], [4, 1.4], [8, 1], [14, 0.6]];

/** What the light of the words does to the backdrop: a rim, a glow, a wide one, and one that fills half the picture. */
const GLOWS: ReadonlyArray<{ blur: number; keys: ReadonlyArray<readonly [number, string]> }> = [
  { blur: 7, keys: [[0, "#ffffff"], [1, "#ffb4bc"], [6, "#ffb4c0"], [10, "#ffd2d6"], [14, "#ffe6e2"], [26, "#ffeae8"], [31, "#ffffff"]] },
  { blur: 30, keys: [[0, "#ffaaaf"], [1, "#ffd2d8"], [10, "#ffe2de"], [13, "#ffeeea"], [21, "#fff0f0"], [26, "#fff6fa"], [31, "#ffffff"]] },
  { blur: 110, keys: [[0, "#ff5057"], [1, "#ff7362"], [4, "#ff5f69"], [5, "#ff4d6c"], [6, "#ff3b78"], [8, "#ff3876"], [10, "#ff6381"], [12, "#ffc9b4"], [13, "#ffbba0"], [15, "#ffc5b9"], [20, "#ffd8bf"], [22, "#ffdfca"], [24, "#ffeed5"], [26, "#fff8e2"], [30, "#fffff6"], [44, "#ffffff"], [47, "#ffeee6"], [49, "#ffeee6"]] },
  { blur: 260, keys: [[0, "#ff353a"], [1, "#ffcbb6"], [2, "#ffaf9e"], [4, "#ff7587"], [5, "#ff3e6e"], [6, "#ff4279"], [8, "#ff538d"], [10, "#ff6fb0"], [12, "#ff5fa5"], [14, "#ff6b99"], [15, "#ffa89d"], [17, "#ffc7ae"], [19, "#ffe9ca"], [22, "#ffffdc"], [26, "#ffffff"]] },
];

export function draw(stage: Stage, frame: number): void {
  backdrop(stage, frame);
  for (const { blur, keys } of GLOWS) {
    const color = colorAt(keys, frame);
    if (color !== "#ffffff") stage.layer((above) => still(above, frame, color), { blur, blend: "multiply" });
  }
  line(stage, frame);
  symbols(stage, frame);
}

/** The words that are there, with the shutter open. */
function line(stage: Stage, frame: number): void {
  const [opens, closes] = [frame - SHUTTER / 2, frame + SHUTTER / 2];
  for (const word of WORDS) {
    const age = frame - Math.ceil(tracks.start(`${word.name}.y`));
    if (age < 0) continue;
    const moved = (["x", "y"] as const).map((axis) => tracks.at(`${word.name}.${axis}`, closes) - tracks.at(`${word.name}.${axis}`, opens));
    const stops = [0, 1, 2].map((i) => colorAt(colors[word.name].map((key) => [key[0] as number, key[i + 1] as string] as const), frame));
    exposed(stage, exposuresFor(Math.hypot(...moved)), (above, time) => write(above, word, opens + (closes - opens) * time, stops), sample(word.name === "got" ? FIRST_FOCUS : FOCUS, age));
  }
}

/** The same words without motion blur, in one colour: what their glow is made of. */
function still(stage: Stage, frame: number, color: string): void {
  for (const word of WORDS) if (frame >= Math.ceil(tracks.start(`${word.name}.y`))) write(stage, word, frame, [color, color, color]);
  signs(stage, frame, color);
}

function write(stage: Stage, { name, text, tracking }: (typeof WORDS)[number], time: number, tint: readonly string[]): void {
  const { x, y, size, tilt } = tracks.group(name, ["x", "y", "size", "tilt"], time);
  const width = measure("headline", text, tracking) * size;
  stage.ctx.save();
  stage.ctx.translate(x, y);
  stage.ctx.rotate(tilt * DEGREES);
  stage.text(text, 0, 0, { font: "headline", size, tracking, color: { from: [0, 0], to: [width, 0], stops: tint.map((color, i) => [i / 2, color] as const) } });
  stage.ctx.restore();
}

interface Sign {
  readonly frame: number;
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  /** How far it moves while the shutter is open. */
  readonly smear: readonly [number, number];
  readonly draw: (stage: Stage, color?: string) => void;
}

/** One sign for a single frame, just before the word it stands for. */
const SIGNS: readonly Sign[] = [
  { frame: 0, x: 576, y: 956, turn: -54.7, smear: [-8, 63], draw: (stage, color = "#fc1020") => sparkle(stage, 142.7, color) },
  { frame: 5, x: 826, y: 954, turn: 4, smear: [0, 0], draw: (stage, color = "#fb0a4c") => snowflake(stage, 97, 11, color) },
  {
    frame: 12, x: 1197, y: 880, turn: 37, smear: [43, 35],
    draw: (stage, color) => {
      const [dx, dy] = [Math.cos(-82 * DEGREES) * 134, Math.sin(-82 * DEGREES) * 134];
      const dawn = stage.ctx.createLinearGradient(-dx, -dy, dx, dy);
      dawn.addColorStop(0, "#fc374b");
      dawn.addColorStop(0.5, "#fc504e");
      dawn.addColorStop(1, "#fc8165");
      blossom(stage, 132.7, color ?? dawn);
    },
  },
];

function signs(stage: Stage, frame: number, color?: string, time = 0.5): void {
  for (const { frame: shown, x, y, turn, smear, draw: paint } of SIGNS) {
    if (shown !== frame) continue;
    stage.ctx.save();
    stage.ctx.translate(x + smear[0] * (time - 0.5), y + smear[1] * (time - 0.5));
    stage.ctx.rotate(turn * DEGREES);
    paint(stage, color);
    stage.ctx.restore();
  }
}

function symbols(stage: Stage, frame: number): void {
  const sign = SIGNS.find((s) => s.frame === frame);
  if (sign) exposed(stage, exposuresFor(Math.hypot(...sign.smear)), (above, time) => signs(above, frame, undefined, time), sign.smear[1] ? 2.3 : 1.2);
}
