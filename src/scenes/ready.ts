/** 279-318: the phone drops into the picture, and on it the app is ready. */
import { colorAt } from "../engine/color.ts";
import { progress } from "../engine/ease.ts";
import { exposed, exposuresFor } from "../engine/shutter.ts";
import { smear, type Smear } from "../engine/smear.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { finishedApp, phoneAt } from "../phone/app.ts";
import { closeup } from "../phone/closeup.ts";

/** The part of a frame's time that the shutter stays open: hardly any, the phone drops in as a row of still pictures. */
const SHUTTER = 0.1;
/** How soft the lens draws the phone. */
const SOFT = 0.6;

/** The lens is off for a few frames after the cut and before the next one. */
const SMEARS: Readonly<Record<number, Smear>> = {
  279: { width: 30, across: 4.5, down: 4 },
  280: { width: 26, across: 3.5, down: 3.5 },
  281: { width: 19, across: 2, down: 2.6 },
  282: { width: 4, across: 1.2, down: 1.5 },
  316: { width: 3, across: 1, down: 1 },
  317: { width: 18.4, across: 2.9, down: 3.5 },
  318: { width: 28.4, across: 4.3, down: 5.2 },
};

/** The air behind the phone: bright in the middle of the picture, dark in its corners. */
const AIR = [
  [0, "#ffb6bf"], [230, "#ffadb7"], [300, "#f9a6ae"], [400, "#ec99a2"], [500, "#da8b93"], [600, "#c57e84"], [700, "#b07076"], [800, "#9c6469"], [900, "#89595d"], [1000, "#794f51"], [1100, "#6c464c"],
] as const;

export function draw(stage: Stage, frame: number): void {
  air(stage);
  const speed = Math.abs(phoneAt(frame + SHUTTER / 2) - phoneAt(frame - SHUTTER / 2));
  exposed(stage, Math.min(16, exposuresFor(speed)), (above, moment) => {
    const time = frame + SHUTTER * (moment - 0.5);
    const phone = phoneAt(time);
    above.at(0, phone, 1, () => closeup(above, () => finishedApp(above, time, phone), progress(time, 278, 287)));
  }, SOFT);
  const lens = SMEARS[frame];
  if (lens) smear(stage, lens);
}

function air({ ctx }: Stage): void {
  const light = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, 1100);
  for (let radius = 0; radius <= 1100; radius += 50) light.addColorStop(radius / 1100, colorAt(AIR, radius));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
