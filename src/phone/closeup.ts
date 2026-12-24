/** The phone seen from straight ahead and close by: its case, its black frame, and what it shows. */
import { mixColor, withAlpha } from "../engine/color.ts";
import type { Stage } from "../engine/stage.ts";

const LEFT = 465.2;
const WIDTH = 989.4;
const TOP = 306.6;
const CORNER = 181;
/** The phone goes on far below the picture. */
const HEIGHT = 2100;

/** How far inside the case the glass begins. */
const GLASS = 43.5;

/** The case and the frame in it, from the outside in: how far inside, and the colour on the left, along the top and on the right. */
const LAYERS: ReadonlyArray<readonly [inset: number, left: string, top: string, right: string]> = [
  [0, "#5e2d28", "#b41d31", "#c83c46"], [2, "#5b1f24", "#b11327", "#a61e30"], [4, "#582215", "#a6161c", "#a51522"], [6, "#6a3a18", "#86250a", "#a0201b"],
  [8, "#865f20", "#ae7933", "#a66031"], [10, "#a6673e", "#a5602c", "#8a5917"], [12, "#821c22", "#ac2c2e", "#80300f"], [14, "#8b1523", "#c82841", "#a51426"],
  [16, "#7a1a28", "#c72a43", "#ac132b"], [18, "#4f232a", "#a33548", "#972039"], [20, "#332c2e", "#4c3034", "#5f2435"], [22, "#242326", "#292a2d", "#2b2423"],
  [24, "#242326", "#434245", "#272629"], [26, "#242326", "#272629", "#272629"], [32, "#242326", "#2b2a2d", "#272629"], [38, "#242326", "#292829", "#272629"],
];

const BUTTONS = [{ x: 458.6, y: 694, height: 131 }, { x: 458.6, y: 904, height: 131 }, { x: 1443.5, y: 1024, height: 200 }] as const;

/** Paints the phone where it lies at rest. `screen` paints the app and is cut to the glass; `dark` is how far its island stands out. */
export function closeup(stage: Stage, screen: () => void, dark = 1): void {
  for (const { x, y, height } of BUTTONS) {
    stage.pill(x, y, 15, height, 6, "#4b3c10");
    stage.pill(x + 2.5, y + 2, 10, height - 4, 5, "#6e5c26");
  }
  for (const [inset, left, top, right] of LAYERS) {
    const color = stage.ctx.createLinearGradient(LEFT, 0, LEFT + WIDTH, 0);
    const bend = CORNER / WIDTH;
    for (const [at, shade] of [[0, left], [bend * 0.5, mixColor(left, top, 0.55)], [bend, top], [1 - bend, top], [1 - bend * 0.5, mixColor(right, top, 0.55)], [1, right]] as const) color.addColorStop(at, shade);
    outline(stage, inset);
    stage.ctx.fillStyle = color;
    stage.ctx.fill();
  }
  gleam(stage);
  stage.pill(891, 339, 139.5, 5.8, 2.9, "#2f2f3a");
  stage.ctx.save();
  outline(stage, GLASS);
  stage.ctx.clip();
  screen();
  stage.ctx.restore();
  edgeOfGlass(stage);
  stage.faded(dark, () => island(stage));
}

/** A lamp shines on the upper right corner of the case: on its gold, on the red inside it and, as a hair of white, on the rim of the frame. */
const GLEAMS: ReadonlyArray<readonly [inset: number, width: number, color: string, strength: number]> = [
  [8.6, 2.6, "#fff0b0", 0.95], [15.6, 5.6, "#ff93a6", 0.75], [20.6, 1.3, "#ffffff", 0.75],
];

function gleam(stage: Stage): void {
  const { ctx } = stage;
  for (const [inset, width, color, strength] of GLEAMS) {
    const lamp = ctx.createRadialGradient(1352, 326, 0, 1352, 326, 150);
    lamp.addColorStop(0, withAlpha(color, strength));
    lamp.addColorStop(0.45, withAlpha(color, strength * 0.7));
    lamp.addColorStop(1, withAlpha(color, 0));
    outline(stage, inset);
    ctx.strokeStyle = lamp;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

/** Light catches the two upper corners of the glass. */
function edgeOfGlass(stage: Stage): void {
  const { ctx } = stage;
  const shine = ctx.createLinearGradient(0, TOP + GLASS, 0, TOP + GLASS + CORNER);
  shine.addColorStop(0, "rgba(255, 255, 255, 0)");
  shine.addColorStop(0.25, "rgba(255, 255, 255, 0.3)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  outline(stage, GLASS);
  ctx.strokeStyle = shine;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function outline({ ctx }: Stage, inset: number): void {
  ctx.beginPath();
  ctx.roundRect(LEFT + inset, TOP + inset, WIDTH - inset * 2, HEIGHT, CORNER - inset);
}

function island(stage: Stage): void {
  stage.pill(833.5, 400.7, 252.5, 75, 37.5, "#242629");
  stage.pill(1021.6, 416, 44, 44, 22, "#25273a", 0.6);
  stage.pill(1033.3, 427.7, 20.6, 20.6, 10.3, "#24305f");
}
