/** 319-467: four petals fly together and turn into the logo; beside it "From idea" becomes "to app". */
import trackData from "../tracks/logo.json" with { type: "json" };
import { colorAt } from "../engine/color.ts";
import { clamp } from "../engine/ease.ts";
import { exposed, exposuresFor } from "../engine/shutter.ts";
import { HEIGHT, WIDTH, type Gradient, type Stage } from "../engine/stage.ts";
import { sample, Tracks, type Keys } from "../engine/track.ts";
import { backdrop } from "./backdrop.ts";
import { foil } from "./foil.ts";
import { petal, PETALS, type Petal } from "./mark.ts";
import { squares, type Square } from "./squares.ts";

const tracks = new Tracks(trackData);

/** The part of a frame's time that the shutter stays open: longer once the words change. */
const SHUTTER: Keys = [[419, 0.5], [420, 0.4], [421, 0.65], [422, 0.75]];
const WORD_SHUTTER = 0.5;
const MOST_EXPOSURES = 32;
const DEGREES = Math.PI / 180;

/** The petals are one thing from here on; before, each has its own way. */
const JOINED = 346;
/** "to app" takes the place of "From idea". */
const CHANGES = 422;
/** The picture goes dark, evenly. */
const DARKENS = { from: 429, black: 453.95, frames: 25.2 };

type Colors = ReadonlyArray<readonly [number, string]>;

/** Two petals come in red and two grey; on their way they take on the colours of the logo. */
const COLORS: Readonly<Record<Petal, Colors>> = {
  green: [[319, "#aaaab1"], [321, "#a9b1af"], [322, "#a7b29b"], [323, "#9ab875"], [324, "#8abe3f"], [325, "#84bd21"], [327, "#7bbd0f"], [331, "#6fbd07"], [338, "#61bd08"], [348, "#60bb07"], [357, "#5bb804"]],
  orange: [[319, "#feb1b5"], [321, "#feb0b2"], [322, "#feaea8"], [323, "#fea993"], [324, "#ffa172"], [325, "#fe9952"], [326, "#fe9338"], [327, "#fd8e16"], [329, "#fb880a"], [331, "#f98208"], [338, "#f77805"], [351, "#f87403"], [360, "#fa6d01"]],
  yellow: [[319, "#d5d2dc"], [321, "#d6d1d3"], [322, "#ddd0c4"], [323, "#e7ce9b"], [324, "#eecc60"], [325, "#efcb35"], [326, "#efc720"], [328, "#eec411"], [334, "#f1c00a"], [342, "#f3be08"], [360, "#f9bd04"]],
  blue: [[319, "#fe9da2"], [321, "#fe99a3"], [322, "#fb97ab"], [323, "#eb94c2"], [324, "#bf98e1"], [325, "#8c9cf0"], [326, "#5c9ef6"], [327, "#399efb"], [328, "#1e9dfc"], [331, "#0b9cfb"], [345, "#0897ff"], [357, "#0790fe"], [360, "#068ffd"]],
};

/** The light round a petal: its colour and how strong it is. It is as soft as half a petal is wide. */
const GLOWS: Readonly<Record<Petal, { colors: Colors; strength: Keys }>> = {
  green: {
    colors: [[321, "#ffffff"], [322, "#f0ff16"], [323, "#e5f316"], [325, "#d4ee16"], [327, "#caef15"], [351, "#caeb16"], [360, "#d3e016"], [376, "#f5ff16"]],
    strength: [[319, 0.45], [320, 0.7], [321, 0.5], [322, 0.06], [323, 0.32], [324, 0.67], [325, 0.88], [327, 1], [330, 0.91], [334, 0.8], [337, 0.73], [344, 0.68], [348, 0.62], [351, 0.54], [354, 0.43], [357, 0.3], [360, 0.25], [376, 0.2]],
  },
  orange: {
    colors: [[320, "#fe2116"], [322, "#fe3616"], [323, "#ff4b16"], [324, "#ff6216"], [326, "#ff7716"], [330, "#ff8516"], [340, "#ff8e16"], [351, "#ff9616"], [357, "#fea616"], [376, "#eea916"]],
    strength: [[319, 0.53], [321, 0.58], [322, 0.64], [323, 0.74], [324, 0.86], [326, 0.91], [328, 0.84], [330, 0.77], [334, 0.64], [340, 0.54], [348, 0.49], [354, 0.37], [357, 0.28], [360, 0.26]],
  },
  yellow: {
    colors: [[321, "#ffffff"], [322, "#e3ff16"], [323, "#f5d016"], [325, "#ffc816"], [357, "#fdc816"]],
    strength: [[319, 0.9], [320, 0.9], [321, 0.5], [322, 0.08], [323, 0.31], [324, 0.55], [325, 0.75], [327, 0.87], [332, 0.82], [337, 0.7], [344, 0.66], [351, 0.54], [354, 0.44], [357, 0.32], [360, 0.28]],
  },
  blue: {
    colors: [[321, "#fc1d16"], [322, "#fd1528"], [323, "#fc157f"], [324, "#e015ff"], [325, "#4215ff"], [326, "#1757ff"], [327, "#1775ff"], [330, "#1791ff"], [334, "#179dff"], [351, "#178eff"], [354, "#1780ff"], [357, "#1762ff"], [366, "#174cff"], [376, "#1f22ff"]],
    strength: [[319, 0.61], [321, 0.62], [322, 0.52], [323, 0.3], [324, 0.2], [325, 0.28], [326, 0.41], [328, 0.54], [330, 0.59], [334, 0.54], [337, 0.47], [344, 0.42], [351, 0.32], [354, 0.24], [357, 0.14], [366, 0.1]],
  },
};

/** The petals come in out of focus. */
const FOCUS: Keys = [[319, 14], [320, 8.5], [321, 5.5], [322, 3.2], [323, 1.8], [325, 1], [328, 0.6]];
const FADES: Keys = [[429, 1], [430, 0.93], [431, 0.84], [432, 0.74], [433, 0.63], [434, 0.49], [435, 0.35], [436, 0.19], [437, 0.07], [438, 0]];

/** Letters and where they stand, in units of the type size. */
type Lettering = ReadonlyArray<readonly [letter: string, x: number]>;
const FROM_IDEA: Lettering = [["F", 0], ["r", 0.5049], ["o", 0.7807], ["m", 1.3026], ["i", 2.2826], ["d", 2.4646], ["e", 3.0055], ["a", 3.517]];
const TO_APP: Lettering = [["t", 0], ["o", 0.2748], ["a", 0.9712], ["p", 1.4594], ["p", 2.001]];
const TO_APP_WIDTH = 2.6;

const INK = "#1f1d1f";
const FROM_SEEN: Keys = [[369, 0.14], [370, 0.3], [371, 0.45], [372, 0.6], [373, 0.75], [374, 0.9], [375, 0.97], [376, 1]];
const TO_SEEN: Keys = [[422, 0.3], [423, 0.56], [424, 0.86], [425, 1], [438, 1], [439, 0.95], [440, 0.87], [441, 0.75], [442, 0.61], [443, 0.46], [444, 0.31], [445, 0.17], [446, 0.05], [447, 0]];
/** "to app" starts out in colours, on its left, in its middle and on its right, and ends as ink. */
const TO_COLORS: readonly Colors[] = [
  [[422, "#f49c18"], [423, "#f3a11e"], [424, "#f5af0c"], [425, "#ebb20f"], [426, "#ddaa08"], [427, "#ca9d04"], [428, "#b08809"], [429, "#9a740a"], [430, "#815f0e"], [431, "#6b4b15"], [432, "#52391b"], [433, "#3d2d21"], [434, "#2c231f"], [435, INK]],
  [[422, "#f7ba40"], [423, "#f0be25"], [424, "#e9c332"], [425, "#ddbe31"], [426, "#c9b11f"], [427, "#b09d11"], [428, "#91850b"], [429, "#7c720c"], [430, "#655e10"], [431, "#514a16"], [432, "#403a1b"], [433, "#332e22"], [434, "#292620"], [435, INK]],
  [[422, "#9ae65e"], [423, "#6de568"], [424, "#6dde89"], [425, "#57d494"], [426, "#34c395"], [427, "#14ab90"], [428, "#008b7d"], [429, "#007770"], [430, "#02615d"], [431, "#0b4c4b"], [432, "#153a3a"], [433, "#1e2d2e"], [434, "#1f2425"], [435, INK]],
];
/** The light that it throws on the backdrop, warm on its left and green on its right. */
const TO_GLOW: Keys = [[422, 0.1], [423, 0.22], [424, 0.45], [425, 0.6], [427, 0.63], [428, 0.55], [429, 0.42], [430, 0.3], [431, 0.16], [432, 0.05], [433, 0]];

const SQUARES: readonly Square[] = [
  { frame: 422, x: 1199, y: 511, color: "#5fb704" }, { frame: 422, x: 690, y: 746, color: "#f3bc09" },
  { frame: 423, x: 701, y: 360, color: "#fcbd00" }, { frame: 423, x: 1180, y: 430, color: "#0990fe" },
  { frame: 423, x: 662, y: 730, color: "#fb6a00" }, { frame: 423, x: 1216, y: 725, color: "#9ecd55" },
];

export function draw(stage: Stage, frame: number): void {
  backdrop(stage, frame);
  const seen = sample(FADES, frame);
  stage.faded(seen, () => glows(stage, frame));
  const open = sample(SHUTTER, frame);
  const flight = (above: Stage, moment: number): void => petals(above, frame + open * (moment - 0.5));
  if (seen > 0) stage.layer((above) => exposed(above, exposures(frame, open), flight, sample(FOCUS, frame)), { alpha: seen });
  words(stage, frame);
  foil(stage, frame);
  squares(stage, SQUARES, frame, 26, 23);
  darkness(stage, frame);
}

interface Place {
  readonly x: number;
  readonly y: number;
  readonly side: number;
  /** In degrees, clockwise. */
  readonly turn: number;
}

function placeOf(name: Petal, time: number): Place {
  const mark = tracks.group("mark", ["x", "y", "side", "turn"], time);
  return time < JOINED ? { ...mark, ...tracks.group(name, ["x", "y", "turn"], time) } : mark;
}

/** Runs `paint` for every petal with its sharp corner at the origin and the petal to the upper right. */
function eachPetal({ ctx }: Stage, time: number, paint: (name: Petal, side: number) => void): void {
  PETALS.forEach((name, i) => {
    const { x, y, side, turn } = placeOf(name, time);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn * DEGREES + (i * Math.PI) / 2);
    paint(name, side);
    ctx.restore();
  });
}

const petals = (stage: Stage, time: number): void => eachPetal(stage, time, (name, side) => petal(stage, side, colorAt(COLORS[name], time)));

function glows(stage: Stage, frame: number): void {
  eachPetal(stage, frame, (name, side) => {
    const { colors, strength } = GLOWS[name];
    stage.layer((above) => petal(above, side, colorAt(colors, frame)), { blur: side / 2, alpha: sample(strength, frame) });
  });
}

/** Enough for the farthest point of the fastest petal. */
function exposures(frame: number, open: number): number {
  const moved = PETALS.map((name) => {
    const [a, b] = [placeOf(name, frame - open / 2), placeOf(name, frame + open / 2)];
    return Math.hypot(a.x - b.x, a.y - b.y) + Math.abs(a.turn - b.turn) * DEGREES * a.side * 1.2;
  });
  return Math.min(MOST_EXPOSURES, exposuresFor(Math.max(...moved)));
}

function words(stage: Stage, frame: number): void {
  const [name, letters, seen] = frame < CHANGES ? (["from", FROM_IDEA, sample(FROM_SEEN, frame)] as const) : (["to", TO_APP, sample(TO_SEEN, frame)] as const);
  if (frame < FROM_SEEN[0][0] || seen <= 0) return;
  const { x, y, size } = tracks.group(name, ["x", "y", "size"], frame);
  const width = TO_APP_WIDTH * size;
  if (name === "to") stage.layer((above) => {
    above.pill(x, y - size / 2, width / 2, size / 2, 0, "#e9bf00");
    above.pill(x + width / 2, y - size / 2, width / 2, size / 2, 0, "#e1ffa8");
  }, { blur: 60, alpha: sample(TO_GLOW, frame) });

  const [opens, closes] = [-0.5, 0.5].map((side) => tracks.group(name, ["x", "y", "size"], frame + side * WORD_SHUTTER));
  // The last letter stands about four sizes from the first, so it moves the most when they grow.
  const distance = Math.hypot(closes.x - opens.x + 4 * (closes.size - opens.size), closes.y - opens.y);
  const color: string | Gradient = name === "from" ? INK : { from: [x, 0], to: [x + width, 0], stops: TO_COLORS.map((colors, i) => [i / 2, colorAt(colors, frame)] as const) };
  stage.faded(seen, () => exposed(stage, Math.max(4, exposuresFor(distance)), (above, moment) => {
    const now = tracks.group(name, ["x", "y", "size"], frame + WORD_SHUTTER * (moment - 0.5));
    for (const [letter, place] of letters) above.text(letter, now.x + place * now.size, now.y, { font: "lockup", size: now.size, color });
  }, 0.35));
}

function darkness({ ctx }: Stage, frame: number): void {
  if (frame <= DARKENS.from) return;
  ctx.fillStyle = `rgba(0, 0, 0, ${1 - clamp((DARKENS.black - frame) / DARKENS.frames)})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
