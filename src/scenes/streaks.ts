/** Streaks of light that sweep down the picture. They belong to a slower film and hold for two or three frames. */
import pictures from "../tracks/dashes.json" with { type: "json" };
import { progress } from "../engine/ease.ts";
import { seeded } from "../engine/random.ts";
import type { Stage } from "../engine/stage.ts";

/** What a streak runs over: on the phone it is only a gleam. */
const LIGHT = {
  air: { core: "#fff4ee", halo: "#f9d493", spread: 2.2, strength: 1 },
  phone: { core: "#ffb4a4", halo: "#ff6a5c", spread: 1.5, strength: 0.8 },
} as const;

/** A streak longer than this crumbles at its ends. */
const CRUMBLES = 60;
/** It sags a little from one end to the other, in steps of this length. */
const PIECE = 24;

export function streaks(stage: Stage, frame: number, over: keyof typeof LIGHT): void {
  const now = pictures.find(({ from, to }) => frame >= from && frame < to);
  if (!now || !now[over].length) return;
  const { core, halo, spread, strength } = LIGHT[over];
  const paint = (above: Stage, grow: number, color: string): void => {
    const random = seeded(now.from);
    const bar = (x: number, y: number, width: number, thickness: number, alpha: number): void =>
      above.pill(x - grow, y - thickness / 2 - grow, width + grow * 2, thickness + grow * 2, thickness / 2 + grow, color, alpha * strength);
    for (const [x, y, width, thickness, light, drop] of now[over]) {
      const pieces = Math.ceil(width / PIECE);
      for (let i = 0; i < pieces; i++) bar(x + (width * i) / pieces, y + (drop * (i + 0.5)) / pieces, width / pieces + 1, thickness * 0.7, light * 0.8);
      // Beads lie along it, and where it is long they go on past its ends.
      const loose = width > CRUMBLES ? 12 + random() * 34 : 0;
      for (let at = -loose; at < width + loose;) {
        const bead = 5 + random() ** 2 * 26;
        const middle = at + bead / 2;
        const inside = Math.min(middle, width - middle);
        const wander = (random() - 0.5) * (inside > 0 ? 1.2 : 5);
        const thick = inside > 0 ? thickness * (0.55 + 0.45 * progress(inside, 0, thickness)) * (0.8 + random() * 0.4) : thickness * 0.4;
        bar(x + at, y + (drop * middle) / width + wander, bead, thick, light * random() * (inside > 0 ? 0.7 : 0.4));
        at += bead * 0.8;
      }
    }
  };
  stage.layer((above) => paint(above, spread, halo), { blur: 3, alpha: 0.75 });
  stage.layer((above) => paint(above, -0.3, core), { blur: 1.3 });
}
