/** The logo: four petals round a point. Each is a square whose corners are round but for the one at the middle. */
import type { Stage } from "../engine/stage.ts";

/** The hole of a petal has the shape of the petal, this much smaller. */
const HOLE = 0.4385;

/** Clockwise from the upper right one. */
export const PETALS = ["green", "orange", "yellow", "blue"] as const;
export type Petal = (typeof PETALS)[number];
export type PetalColors = Readonly<Record<Petal, string>>;

/** One petal; its sharp corner sits on the origin and it opens to the upper right. */
export function petal({ ctx }: Stage, side: number, color: string | CanvasGradient): void {
  const middle = side / 2;
  ctx.beginPath();
  for (const radius of [middle, middle * HOLE]) {
    ctx.moveTo(middle - radius, -middle + radius);
    ctx.arc(middle, -middle, radius, Math.PI, Math.PI / 2);
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill("evenodd");
}

/** All four around the origin, `turn` in radians. */
export function mark(stage: Stage, side: number, turn: number, colors: PetalColors): void {
  PETALS.forEach((name, i) => {
    stage.ctx.save();
    stage.ctx.rotate(turn + (i * Math.PI) / 2);
    petal(stage, side, colors[name]);
    stage.ctx.restore();
  });
}
