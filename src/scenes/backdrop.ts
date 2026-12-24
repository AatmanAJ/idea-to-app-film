/** The pale pink air behind the words and the prompt, and the dark edge of the picture. */
import { channels, colorAt } from "../engine/color.ts";
import { platform } from "../engine/platform.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { sample, type Keys } from "../engine/track.ts";
import { pool } from "./light.ts";

const AIR = [
  [0, "#fee7f1"], [4, "#fee9f1"], [6, "#fee7ee"], [8, "#fee8ef"], [10, "#feeaf1"], [13, "#feecf0"], [17, "#feecf1"], [21, "#feedf3"], [26, "#feedf5"],
  [38, "#feecf4"], [44, "#feeef5"], [49, "#fde8f2"], [51, "#feebf4"], [54, "#feeef4"], [58, "#feecf4"], [64, "#feebf3"], [74, "#feeaf3"], [82, "#feeaf2"], [94, "#ffeaf2"],
] as const;

/** A lamp with cream-coloured light travels round the words: down on their right, up behind them, and off to the left. */
const LAMP: Readonly<Record<"x" | "y" | "spread" | "strength", Keys>> = {
  x: [
    [2, 860], [4, 895], [6, 940], [8, 993], [10, 1040], [11, 1116], [13, 1205], [15, 1284], [17, 1355], [19, 1425], [21, 1472], [23, 1528], [25, 1568], [28, 1628], [31, 1680],
    [35, 1680], [39, 1666], [40, 1645], [42, 1580], [44, 1465], [46, 1306], [48, 1152], [50, 1100], [51, 1025], [52, 985], [53, 887], [55, 750], [57, 577], [59, 430], [61, 300], [64, 120], [67, 0], [70, -150],
  ],
  y: [
    [2, -320], [4, -260], [6, -140], [8, 70], [10, 265], [11, 416], [13, 580], [15, 705], [17, 845], [19, 905], [21, 937], [23, 977], [25, 1002], [28, 1028], [31, 1040],
    [35, 982], [39, 910], [40, 890], [42, 812], [44, 698], [46, 575], [48, 465], [50, 430], [51, 395], [52, 330], [53, 257], [55, 187], [57, 68], [59, -20], [61, -90], [64, -180], [70, -260],
  ],
  spread: [
    [2, 308], [8, 301], [10, 273], [11, 248], [13, 182], [15, 167], [17, 173], [21, 205], [23, 243], [26, 320], [30, 397], [40, 411], [42, 387], [44, 340], [46, 348], [48, 398],
    [50, 430], [52, 410], [53, 305], [55, 317], [57, 372], [61, 460], [64, 480], [70, 400],
  ],
  strength: [[52, 1], [53, 0.7], [57, 0.7], [59, 1], [72, 1], [76, 0]],
};
const CREAM = "#fffcf9";

/** The air is never quite even: two opposite corners are a breath warmer, the other two a breath lighter. */
const WARM = { color: channels("#f2dfd6"), alpha: 0.17 };
const LIGHT = { color: channels("#fbfdf5"), alpha: 0.28 };
const CORNERS = { width: 240, height: 135 };

let corners: HTMLCanvasElement | undefined;

function paintCorners(): HTMLCanvasElement {
  const { width, height } = CORNERS;
  const canvas = platform().canvas(width, height) as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const across = ((i % width) + 0.5) / width - 0.5;
    const down = (Math.floor(i / width) + 0.5) / height - 0.5;
    const saddle = across * down * 4;
    const { color, alpha } = saddle > 0 ? WARM : LIGHT;
    image.data.set([...color, 255 * alpha * (1 - Math.exp(-2.2 * Math.abs(saddle)))], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function backdrop(stage: Stage, frame: number): void {
  stage.background(colorAt(AIR, frame));
  stage.ctx.drawImage((corners ??= paintCorners()), 0, 0, WIDTH, HEIGHT);
  const [x, y, spread, strength] = [LAMP.x, LAMP.y, LAMP.spread, LAMP.strength].map((keys) => sample(keys, frame));
  pool(stage, x, y, spread, CREAM, strength);
}

/** For a moment the picture is a hair too small for its frame, and black shows round it. */
const SHRUNK: Keys = [[111, 0], [112, 0.24], [114, 0.85], [118, 1.6], [123, 1.6], [126, 1.13], [129, 0.34], [130, 0]];

export function pictureEdge(stage: Stage, frame: number): void {
  const across = sample(SHRUNK, frame);
  if (across <= 0) return;
  const down = across * 0.55;
  for (const [x, y, w, h] of [[0, 0, across, HEIGHT], [WIDTH - across, 0, across, HEIGHT], [0, 0, WIDTH, down], [0, HEIGHT - down, WIDTH, down]] as const) {
    stage.ctx.fillStyle = "#000000";
    stage.ctx.fillRect(x, y, w, h);
  }
}
