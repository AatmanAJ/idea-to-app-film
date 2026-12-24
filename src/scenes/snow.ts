/** 175-218: snow that a strong wind drives past the camera. */
import { lerp, progress } from "../engine/ease.ts";
import { seeded } from "../engine/random.ts";
import type { Stage } from "../engine/stage.ts";
import { sample, type Keys } from "../engine/track.ts";

/** It starts to show through the red of the button, and is gone when the phone has turned round. */
const SNOWFALL: Keys = [[174, 0], [176, 0.2], [178, 0.42], [179, 0.6], [181, 0.95], [184, 1], [197, 1], [204, 0.75], [211, 0.4], [219, 0]];
/** How far the wind has carried the nearest flakes. */
const FALLEN: Keys = [[176, -71], [177, -71], [178, -38], [179, -37], [180, 0], [182, 36], [183, 36], [186, 104], [189, 164], [192, 235], [196, 319], [200, 394], [206, 486], [214, 575], [220, 625]];

interface Flake {
  readonly x: number;
  readonly y: number;
  /** Half its length and half its width. */
  readonly long: number;
  readonly wide: number;
  readonly tilt: number;
  readonly near: number;
  readonly alpha: number;
}

const FLAKES: readonly Flake[] = (() => {
  const random = seeded(24);
  return Array.from({ length: 360 }, (): Flake => {
    const near = random() ** 2;
    const long = 5.5 + near * 9 + random() * 3;
    return {
      x: random() * 2100 - 120, y: random() * 1500 - 330, long, wide: long * (0.42 + random() * 0.3),
      tilt: -0.12 - random() * 0.35 + (random() < 0.2 ? 0.5 : 0), near: 0.25 + near * 0.55, alpha: 0.12 + random() ** 2 * 0.45,
    };
  });
})();

/** The few that pass close to the camera, soft and large, each on its own way. */
interface Passing extends Omit<Flake, "x" | "y" | "near"> {
  readonly x: Keys;
  readonly y: Keys;
  /** How much larger it is at the end of its way. */
  readonly grows: number;
}

const PASSING: readonly Passing[] = [
  { x: [[181, 960], [183, 983], [185, 1029], [187, 1083], [190, 1229], [193, 1325], [195, 1428], [198, 1659], [200, 1786], [203, 1930]], y: [[181, -20], [183, 20], [185, 54], [187, 92], [190, 219], [193, 296], [195, 369], [198, 503], [200, 584], [203, 672]], long: 60, wide: 36, tilt: -0.42, alpha: 0.48, grows: 1.5 },
  { x: [[176, 1148], [181, 1172], [184, 1194], [187, 1212], [190, 1238], [193, 1255], [200, 1294], [207, 1322], [212, 1340]], y: [[176, 215], [181, 283], [184, 345], [187, 400], [190, 480], [193, 523], [200, 674], [207, 780], [212, 850]], long: 34, wide: 28, tilt: -0.1, alpha: 0.46, grows: 1.1 },
  { x: [[185, -10], [187, 26], [190, 107], [193, 173], [195, 238], [198, 330]], y: [[185, 790], [187, 833], [190, 960], [193, 1018], [195, 1062], [198, 1150]], long: 56, wide: 42, tilt: -0.3, alpha: 0.4, grows: 1.2 },
  { x: [[190, 300], [193, 250], [195, 211], [198, 146], [200, 123], [204, 80]], y: [[190, 20], [193, 142], [195, 284], [198, 599], [200, 768], [204, 1100]], long: 70, wide: 16, tilt: 0.08, alpha: 0.16, grows: 1 },
  { x: [[178, 185], [184, 181], [190, 160], [195, 144], [200, 146], [204, 157], [207, 173], [212, 200]], y: [[178, 60], [184, 162], [190, 262], [195, 340], [200, 442], [204, 560], [207, 630], [212, 770]], long: 32, wide: 18, tilt: 0.1, alpha: 0.26, grows: 1.1 },
  { x: [[178, 990], [181, 1004], [184, 1016], [188, 1040]], y: [[178, 930], [181, 992], [184, 1040], [188, 1110]], long: 32, wide: 22, tilt: -0.1, alpha: 0.38, grows: 1.1 },
  { x: [[180, 1430], [190, 1500], [200, 1575]], y: [[180, 20], [190, 190], [200, 330]], long: 30, wide: 14, tilt: -0.3, alpha: 0.22, grows: 1.1 },
];

export function snow(stage: Stage, frame: number): void {
  const falling = sample(SNOWFALL, frame);
  if (falling <= 0) return;
  const { ctx } = stage;
  const fallen = sample(FALLEN, frame);
  const flake = (x: number, y: number, long: number, wide: number, tilt: number, alpha: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(wide, long);
    ctx.globalAlpha = alpha * falling;
    ctx.fillStyle = soft;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  soft.addColorStop(0, "#fff2ee");
  soft.addColorStop(0.45, "rgba(255, 242, 238, 0.8)");
  soft.addColorStop(1, "rgba(255, 242, 238, 0)");
  for (const { x, y, long, wide, tilt, near, alpha } of FLAKES) flake(x + fallen * near * 0.36, y + fallen * near, long, wide, tilt, alpha);
  for (const { x, y, long, wide, tilt, alpha, grows } of PASSING) {
    const [from, to] = [y[0][0], y[y.length - 1][0]];
    if (frame < from || frame > to) continue;
    const size = lerp(1, grows, progress(frame, from, to));
    flake(sample(x, frame), sample(y, frame), long * size, wide * size, tilt, alpha);
  }
}
