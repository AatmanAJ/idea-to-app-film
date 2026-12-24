/** 179-278: out of a flurry of snow comes the phone in its Christmas case, turns round, and shows an app being built. */
import { colorAt, withAlpha } from "../engine/color.ts";
import { sample, type Keys } from "../engine/track.ts";
import { smear, type Smear } from "../engine/smear.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { paintPhone } from "../phone/shot.ts";
import { snow } from "./snow.ts";
import { streaks } from "./streaks.ts";
import { squares, type Square } from "./squares.ts";

const AIR = [
  [179, "#fcbbb3"], [182, "#fab9af"], [186, "#fcb5ad"], [190, "#fab4a9"], [196, "#f9b1a9"], [200, "#fab4ab"], [208, "#fec0b9"], [216, "#fec7c0"], [224, "#ffcac4"], [232, "#feccc6"],
] as const;
const GLOW = [
  [179, "#fcc0b8"], [186, "#fcbcb3"], [190, "#fabbaf"], [196, "#fbbeb5"], [200, "#fabeb2"], [208, "#fec3bd"], [216, "#fecbc3"], [224, "#ffcfc6"], [240, "#fed3cc"],
] as const;

const SQUARES: readonly Square[] = [
  { frame: 240, x: 1176, y: 16, color: "#2b2422" }, { frame: 240, x: 1275, y: 204, color: "#2b2422" }, { frame: 240, x: 1209, y: 364, color: "#2b2422" },
  { frame: 241, x: 978, y: 15, color: "#2b2422" }, { frame: 241, x: 1040, y: 86, color: "#2b2422" }, { frame: 241, x: 1084, y: 216, color: "#2b2422" },
  { frame: 242, x: 795, y: 320, color: "#fbf3a0" }, { frame: 242, x: 646, y: 447, color: "#c4182f" }, { frame: 242, x: 780, y: 570, color: "#efb23a" },
  { frame: 243, x: 1030, y: 320, color: "#ffe75e" }, { frame: 243, x: 1227, y: 460, color: "#d8223b" }, { frame: 243, x: 1019, y: 581, color: "#f7b323" },
];

/** How soft the lens draws the phone. */
const SOFT: Keys = [[188, 0], [194, 0.5], [200, 0.6], [236, 0.5], [242, 0.7], [244, 0.85], [246, 0.75], [275, 0.75], [276, 1.5]];

/** The colours of the phone grow strong just before the cut. */
const VIVID: Keys = [[275, 1], [276, 1.08], [277, 1.4], [278, 1.5]];

/** The lens smears the picture just before the cut. */
const SMEARS: Readonly<Record<number, Smear>> = {
  277: { width: 16.3, across: 3, down: 3.5 },
  278: { width: 28.7, across: 3, down: 5.8 },
};

export function draw(stage: Stage, frame: number): void {
  air(stage, frame);
  snow(stage, frame);
  streaks(stage, frame, "air");
  stage.layer((above) => paintPhone(above, frame), { blur: sample(SOFT, frame), filter: `saturate(${sample(VIVID, frame)})` });
  streaks(stage, frame, "phone");
  squares(stage, SQUARES, frame, 50, 54);
  const lens = SMEARS[frame];
  if (lens) smear(stage, lens);
}

function air(stage: Stage, frame: number): void {
  const [base, glow] = [colorAt(AIR, frame), colorAt(GLOW, frame)];
  stage.background(base);
  const { ctx } = stage;
  const pool = ctx.createRadialGradient(260, 330, 0, 260, 330, 860);
  pool.addColorStop(0, glow);
  pool.addColorStop(1, withAlpha(glow, 0));
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
