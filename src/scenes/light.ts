/** Soft pools of light on the backdrop: bright in the middle, gone without an edge. */
import { withAlpha } from "../engine/color.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";

/** Where the bell curve has died away, in standard deviations. */
const REACH = 3;
const STOPS = 12;

/** Light of a colour around (x, y); `spread` is the standard deviation of its bell curve. */
export function pool(stage: Stage, x: number, y: number, spread: number, color: string, strength = 1): void {
  if (strength <= 0) return;
  const { ctx } = stage;
  ctx.fillStyle = bell(ctx.createRadialGradient(x, y, 0, x, y, spread * REACH), color, strength);
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Adds light to what is painted already: a bell curve that is `across` wide and `down` high. */
export function glow({ ctx }: Stage, x: number, y: number, across: number, down: number, color: string): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  ctx.scale(across, down);
  ctx.fillStyle = bell(ctx.createRadialGradient(0, 0, 0, 0, 0, REACH), color, 1);
  ctx.fillRect(-REACH, -REACH, REACH * 2, REACH * 2);
  ctx.restore();
}

function bell(light: CanvasGradient, color: string, strength: number): CanvasGradient {
  for (let i = 0; i <= STOPS; i++) {
    const at = i / STOPS;
    light.addColorStop(at, withAlpha(color, i === STOPS ? 0 : Math.exp(-((at * REACH) ** 2) / 2) * strength));
  }
  return light;
}
