/** 123-178: at the end of the bar waits a red button. The pointer comes, clicks, and the button fills the picture. */
import trackData from "../tracks/press.json" with { type: "json" };
import { colorAt } from "../engine/color.ts";
import { rim } from "../engine/lens.ts";
import { exposed, exposuresFor } from "../engine/shutter.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { backdrop, pictureEdge } from "./backdrop.ts";
import { hand } from "./hand.ts";
import { snow } from "./snow.ts";

const tracks = new Tracks(trackData);

/** The part of a frame's time that the shutter stays open. */
const SHUTTER = 0.57;
const MIDDLE = 540;

const BAR = { color: "#2f2f2f", height: 347, corner: 87 };
/** The button's middle, seen from the end of the bar. */
const GAP = 246;
/** Pressed, the button lights up; growing, it pales until it is the colour of the next shot. */
const RED = [
  [154, "#fe0506"], [155, "#fe0707"], [156, "#fe0909"], [157, "#fe1010"], [158, "#ff1716"], [159, "#fe2b2a"], [160, "#fd3f3d"], [161, "#fd534e"], [162, "#fe6461"], [163, "#fe736f"], [164, "#fe817c"],
  [165, "#fe8987"], [166, "#fe928e"], [167, "#fe9a96"], [168, "#ffa29e"], [169, "#ffa8a1"], [170, "#feaba7"], [171, "#feb1aa"], [172, "#fdb4ae"], [173, "#feb9b4"], [175, "#febcb7"], [178, "#fcbdb4"],
] as const;

export function draw(stage: Stage, frame: number): void {
  backdrop(stage, frame);
  const opens = frame - SHUTTER / 2;
  const [before, after] = [opens, opens + SHUTTER].map(handAt);
  const distance = Math.max(Math.hypot(after.x - before.x, after.y - before.y) * 1.6, Math.abs(tracks.at("bar.end", opens + SHUTTER) - tracks.at("bar.end", opens)), tracks.at("disc.spread", frame));
  exposed(stage, Math.max(8, exposuresFor(distance)), (above, time) => {
    const now = opens + SHUTTER * time;
    bar(above, now);
    button(above, frame, time);
    arrow(above, now);
    hand(above, handAt(now));
  }, 0.55);
  snow(stage, frame);
  rim(stage);
  pictureEdge(stage, frame);
}

const handAt = (time: number) => tracks.group("hand", ["x", "y", "turn", "size"], time);

function bar({ ctx }: Stage, time: number): void {
  const end = tracks.at("bar.end", time);
  ctx.fillStyle = BAR.color;
  ctx.beginPath();
  ctx.roundRect(-BAR.corner * 2, MIDDLE - BAR.height / 2, end + BAR.corner * 2, BAR.height, BAR.corner);
  ctx.fill();
}

const buttonX = (time: number): number => tracks.at("bar.end", time) + GAP;

/** Its size jumps while the shutter is open. The square that it is cut from grows more slowly, and flattens its four sides. */
function button({ ctx }: Stage, frame: number, time: number): void {
  const spread = tracks.at("disc.spread", frame);
  const radius = tracks.at("disc.radius", frame);
  const half = radius - 0.37 * spread + 0.5 * spread * (time - 0.5);
  ctx.save();
  ctx.translate(buttonX(frame + SHUTTER * (time - 0.5)), MIDDLE);
  if (frame >= 154) {
    ctx.beginPath();
    ctx.rect(-half, -half, half * 2, half * 2);
    ctx.clip();
  }
  ctx.fillStyle = colorAt(RED, frame);
  ctx.beginPath();
  ctx.arc(0, 0, radius + spread * (time - 0.5), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const ARROW = { tail: -75.6, tip: 72.6, barb: { x: 12.65, y: 59.9 }, width: 17.2 };

/** It turns from "send" to "up" while it fades. */
function arrow({ ctx }: Stage, time: number): void {
  const { turn, size, alpha } = tracks.group("arrow", ["turn", "size", "alpha"], time);
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(buttonX(time), MIDDLE);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(ARROW.tail, 0);
  ctx.lineTo(ARROW.tip, 0);
  ctx.moveTo(ARROW.barb.x, -ARROW.barb.y);
  ctx.lineTo(ARROW.tip, 0);
  ctx.lineTo(ARROW.barb.x, ARROW.barb.y);
  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = alpha;
  ctx.lineWidth = ARROW.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}
