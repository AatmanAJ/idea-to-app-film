/**
 * The lens smears the picture sideways, as it does at the film's two fastest cuts.
 *
 * Bright spots win over dark ones in such a blur: white letters get fat and stay white. That is why the picture is
 * averaged in a scale in which bright counts for much more than dark, and not in colour codes.
 */
import type { Stage } from "./stage.ts";

export interface Smear {
  /** Width of the streak that every point leaves, in the units of the stage. */
  readonly width: number;
  /** Standard deviations of the soft blur that comes with it. */
  readonly across: number;
  readonly down: number;
}

/** How much more bright counts than dark: light itself would be 2.2. */
const BRIGHT = 3.6;
/** Steps in which an averaged value is turned back into a colour code. */
const FINE = 4096;

const codeToPower = Float32Array.from({ length: 256 }, (_, code) => (code / 255) ** BRIGHT);
const powerToCode = Uint8ClampedArray.from({ length: FINE + 1 }, (_, i) => Math.round(255 * (i / FINE) ** (2 / BRIGHT)));

export function smear({ ctx, scale }: Stage, { width, across, down }: Smear): void {
  if (width <= 0) return;
  const { width: columns, height: rows } = ctx.canvas;
  const image = ctx.getImageData(0, 0, columns, rows);
  const sideways = convolve(bell(across * scale), streak(width * scale));
  const upright = bell(down * scale);
  const plate = new Float32Array(columns * rows);
  const swept = new Float32Array(columns * rows);
  for (let channel = 0; channel < 3; channel++) {
    for (let i = 0; i < plate.length; i++) plate[i] = codeToPower[image.data[i * 4 + channel]];
    sweep(plate, swept, sideways, columns, rows, 1, columns);
    sweep(swept, plate, upright, rows, columns, columns, 1);
    for (let i = 0; i < plate.length; i++) image.data[i * 4 + channel] = powerToCode[Math.round(Math.sqrt(Math.min(1, plate[i])) * FINE)];
  }
  ctx.putImageData(image, 0, 0);
}

/** Weights of a bell curve, from its left end to its right one. */
function bell(deviation: number): Float32Array {
  const reach = Math.ceil(deviation * 3);
  return normal(Float32Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * Math.max(deviation, 1e-3) ** 2))));
}

/** Weights of an even streak. */
function streak(width: number): Float32Array {
  const reach = Math.ceil(width / 2);
  return normal(Float32Array.from({ length: reach * 2 + 1 }, (_, i) => Math.min(1, Math.max(0, width / 2 + 0.5 - Math.abs(i - reach)))));
}

function normal(weights: Float32Array): Float32Array {
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((weight) => weight / sum);
}

function convolve(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(a.length + b.length - 1);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}

/** Averages along lines of `length` points that lie `step` apart; the lines themselves lie `next` apart. */
function sweep(from: Float32Array, to: Float32Array, weights: Float32Array, length: number, lines: number, step: number, next: number): void {
  const reach = (weights.length - 1) / 2;
  const padded = new Float32Array(length + reach * 2);
  for (let line = 0; line < lines; line++) {
    const start = line * next;
    for (let i = 0; i < padded.length; i++) padded[i] = from[start + Math.min(length - 1, Math.max(0, i - reach)) * step];
    for (let i = 0; i < length; i++) {
      let sum = 0;
      for (let k = 0; k < weights.length; k++) sum += padded[i + k] * weights[k];
      to[start + i * step] = sum;
    }
  }
}
