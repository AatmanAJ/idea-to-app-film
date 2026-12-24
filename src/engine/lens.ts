/** What the camera's lens does near the left and right rim of the picture: it blurs a little and pulls the colours apart. */
import { onSheet } from "./sheets.ts";
import { HEIGHT, WIDTH, type Stage } from "./stage.ts";

/** Where the rim begins and where it is at its strongest, measured from the middle of the picture. */
const BEGINS = 670;
const FULL = 950;
const BLUR = 2.1;

/** One picture per primary colour, moved by this much down and to the right. */
const SPLIT = [
  { color: "#ff0000", shift: -0.4 },
  { color: "#00ff00", shift: 0.8 },
  { color: "#0000ff", shift: 2.1 },
] as const;

/** The rim is laid on in rings, so that the colours drift apart gradually. */
const RINGS = 4;

export function rim(stage: Stage): void {
  const { ctx } = stage;
  const { width, height } = ctx.canvas;
  onSheet(width, height, (before) => {
    before.drawImage(ctx.canvas, 0, 0);
    for (let ring = 1; ring <= RINGS; ring++) onSheet(width, height, (split) => {
      pullApart(split, before.canvas, (ring / RINGS) * stage.scale);
      cutOut(split, ring);
      ctx.drawImage(split.canvas, 0, 0, WIDTH, HEIGHT);
    });
  });
}

/** Puts the picture together again from its three colours, each a little blurred and a little out of place. */
function pullApart(split: CanvasRenderingContext2D, picture: HTMLCanvasElement, strength: number): void {
  const { width, height } = picture;
  split.globalCompositeOperation = "lighter";
  for (const { color, shift } of SPLIT) onSheet(width, height, (plate) => {
    plate.drawImage(picture, 0, 0);
    plate.filter = `blur(${BLUR * strength}px)`;
    plate.drawImage(picture, shift * strength, shift * strength);
    plate.filter = "none";
    plate.globalCompositeOperation = "multiply";
    plate.fillStyle = color;
    plate.fillRect(0, 0, width, height);
    split.drawImage(plate.canvas, 0, 0);
  });
}

/** Leaves only what lies beyond the inner edge of a ring. */
function cutOut(split: CanvasRenderingContext2D, ring: number): void {
  const { width, height } = split.canvas;
  const step = (FULL - BEGINS) / RINGS;
  const [starts, there] = [BEGINS + (ring - 1) * step, BEGINS + ring * step];
  const mask = split.createLinearGradient(0, 0, width, 0);
  const half = WIDTH / 2;
  for (const [distance, alpha] of [[half, 1], [there, 1], [starts, 0]] as const) {
    mask.addColorStop((half - distance) / WIDTH, `rgba(0, 0, 0, ${alpha})`);
    mask.addColorStop((half + distance) / WIDTH, `rgba(0, 0, 0, ${alpha})`);
  }
  split.globalCompositeOperation = "destination-in";
  split.fillStyle = mask;
  split.fillRect(0, 0, width, height);
}
