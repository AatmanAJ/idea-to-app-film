/** The pointer: a white glove with a dark outline, drawn upright with its index finger up. */
import { platform } from "../engine/platform.ts";
import type { Stage } from "../engine/stage.ts";

/** Drawn eight times as large as it is on screen, with (900, 900) on the point that it hangs from. */
const UNITS = 8;
const PIVOT = 900;
const OUTLINE = { color: "#3a383a", width: 74 };
const SKIN = "#fdfbfc";

const HAND = `
  M 513 957 L 372 326 C 352 218 412 125 497 125 C 574 125 612 185 632 262 C 658 366 690 560 713 744
  C 706 590 748 512 826 512 C 912 512 950 566 958 640 L 965 738
  C 962 600 1012 525 1098 525 C 1184 525 1222 580 1230 668 L 1236 752
  C 1232 690 1286 626 1356 626 C 1432 626 1484 684 1484 780
  C 1490 930 1484 1090 1420 1220 C 1366 1326 1244 1420 1242 1590 L 1241 1640 Q 1240 1674 1206 1674
  L 1106 1674 Q 1074 1674 1052 1640 L 993 1540 Q 975 1512 957 1540 L 895 1636 Q 872 1670 838 1670 L 596 1670 Q 560 1670 560 1634
  L 558 1580 C 556 1490 520 1470 440 1390 C 374 1318 344 1236 284 1152
  C 244 1086 191 1037 155 982 C 84 875 154 757 257 756 C 346 756 424 834 513 957 Z`;
/** The three stitches on its back. */
const STITCHES = { path: "M 786 1000 L 781 1349 M 971 1000 L 967 1350 M 1160 1003 L 1155 1352", width: 82 };

export interface HandPose {
  readonly x: number;
  readonly y: number;
  /** Clockwise, in degrees. */
  readonly turn: number;
  readonly size: number;
}

export function hand({ ctx }: Stage, { x, y, turn, size }: HandPose): void {
  const outline = platform().path(HAND);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(size / UNITS, size / UNITS);
  ctx.translate(-PIVOT, -PIVOT);
  ctx.fillStyle = SKIN;
  ctx.fill(outline);
  ctx.strokeStyle = OUTLINE.color;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = OUTLINE.width;
  ctx.stroke(outline);
  ctx.lineWidth = STITCHES.width;
  ctx.stroke(platform().path(STITCHES.path));
  ctx.restore();
}
