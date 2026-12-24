/**
 * Motion blur the way a camera makes it: the shutter stays open for a while, and what is painted at several
 * instants in that time is averaged.
 */
import { onSheet } from "./sheets.ts";
import { Stage } from "./stage.ts";

/** More pictures than this make no visible difference. */
const MOST = 64;

/** How many pictures a movement of `distance` needs so that they melt into one smear. */
export const exposuresFor = (distance: number): number =>
  Math.min(MOST, 2 ** Math.ceil(Math.log2(Math.max(1, distance / 1.4))));

/**
 * Paints on transparent sheets while a time runs from 0 to 1 and lays their average over the picture.
 * `count` is a power of two: averaging in pairs keeps the rounding errors of 8-bit sheets from adding up.
 */
export function exposed(stage: Stage, count: number, paint: (stage: Stage, time: number) => void, blur = 0): void {
  const { ctx } = stage;
  const { width, height } = ctx.canvas;
  const average = (sheet: CanvasRenderingContext2D, from: number, size: number): void => {
    if (size <= 1) {
      sheet.setTransform(ctx.getTransform());
      paint(new Stage(sheet), (from + 0.5) / count);
      return;
    }
    sheet.globalAlpha = 0.5;
    sheet.globalCompositeOperation = "lighter";
    for (const start of [from, from + size / 2]) {
      onSheet(width, height, (half) => {
        average(half, start, size / 2);
        sheet.drawImage(half.canvas, 0, 0);
      });
    }
  };
  onSheet(width, height, (sheet) => {
    average(sheet, 0, count);
    ctx.save();
    if (blur > 0) ctx.filter = `blur(${blur * stage.scale}px)`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sheet.canvas, 0, 0);
    ctx.restore();
  });
}
