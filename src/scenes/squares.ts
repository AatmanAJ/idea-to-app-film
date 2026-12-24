/** Small squares that flash for a single frame, a mark of the edit. */
import type { Stage } from "../engine/stage.ts";

export interface Square {
  readonly frame: number;
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

export function squares(stage: Stage, all: readonly Square[], frame: number, width: number, height = width): void {
  const now = all.filter((square) => square.frame === frame);
  if (now.length) stage.layer((above) => {
    for (const { x, y, color } of now) above.pill(x, y, width, height, 1, color);
  }, { blur: 0.7 });
}
