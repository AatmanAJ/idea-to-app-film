/** The little signal processing a mix needs. Nothing here makes sound; it only shapes recordings. */
import { channels, decibels, excerpt, RATE, silence, type Clip } from "./clip.ts";

type Coefficients = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];

function biquad(clip: Clip, [b0, b1, b2, a1, a2]: Coefficients): void {
  for (const x of channels(clip)) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const input = x[i];
      const output = b0 * input + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = input;
      y2 = y1;
      y1 = output;
      x[i] = output;
    }
  }
}

/** Second-order Butterworth filters (Robert Bristow-Johnson's cookbook). */
export function highpass(clip: Clip, hz: number): void {
  const { cos, alpha } = pole(hz);
  biquad(clip, normalise((1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alpha, -2 * cos, 1 - alpha));
}

export function lowpass(clip: Clip, hz: number): void {
  const { cos, alpha } = pole(hz);
  biquad(clip, normalise((1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, -2 * cos, 1 - alpha));
}

/** A bell curve: `db` more or less around `hz`. */
export function bell(clip: Clip, hz: number, db: number, q: number): void {
  const a = 10 ** (db / 40);
  const w = (2 * Math.PI * hz) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  biquad(clip, normalise(1 + alpha * a, -2 * cos, 1 - alpha * a, 1 + alpha / a, -2 * cos, 1 - alpha / a));
}

const pole = (hz: number) => {
  const w = (2 * Math.PI * hz) / RATE;
  return { cos: Math.cos(w), alpha: Math.sin(w) / Math.SQRT2 };
};

const normalise = (b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): Coefficients => [
  b0 / a0,
  b1 / a0,
  b2 / a0,
  a1 / a0,
  a2 / a0,
];

/** Varispeed, like tape: pitch and length change together. With `to`, the pitch slides there over the clip. */
export function repitch(clip: Clip, semitones: number, to = semitones): Clip {
  if (semitones === 0 && to === 0) return clip;
  const n = clip.left.length - 1;
  const speed = (at: number) => 2 ** ((semitones + ((to - semitones) * at) / n) / 12);
  const slowest = Math.min(speed(0), speed(n));
  const out = silence(Math.ceil(n / slowest));
  let length = 0;
  for (let at = 0; at < n && length < out.left.length; at += speed(at)) {
    const k = Math.floor(at);
    const u = at - k;
    out.left[length] = clip.left[k] + (clip.left[k + 1] - clip.left[k]) * u;
    out.right[length] = clip.right[k] + (clip.right[k + 1] - clip.right[k]) * u;
    length++;
  }
  return { left: out.left.subarray(0, length), right: out.right.subarray(0, length) };
}

export function reverse(clip: Clip): void {
  for (const x of channels(clip)) x.reverse();
}

/** Raised-cosine fades at both ends, in seconds. */
export function fade(clip: Clip, into: number, out: number): void {
  const head = Math.min(clip.left.length, Math.round(into * RATE));
  const tail = Math.min(clip.left.length, Math.round(out * RATE));
  for (const x of channels(clip)) {
    for (let i = 0; i < head; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / head);
    for (let i = 0; i < tail; i++) x[x.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / tail);
  }
}

export const peak = (clip: Clip): number =>
  channels(clip).reduce((most, x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), most), 0);

export function scale(clip: Clip, gain: number): void {
  for (const x of channels(clip)) for (let i = 0; i < x.length; i++) x[i] *= gain;
}

/** Index of the transient: the first sample within 20 dB of the peak. This is what lands on the frame. */
export function attack(clip: Clip): number {
  const threshold = peak(clip) * decibels(-20);
  return clip.left.findIndex((v, i) => Math.abs(v) >= threshold || Math.abs(clip.right[i]) >= threshold);
}

/** Index of the loudest 10 ms: where a swish passes the listener. */
export function swell(clip: Clip): number {
  const window = 0.01 * RATE;
  let best = 0;
  let loudest = 0;
  let energy = 0;
  for (let i = 0; i < clip.left.length; i++) {
    energy += clip.left[i] ** 2 + clip.right[i] ** 2;
    if (i >= window) energy -= clip.left[i - window] ** 2 + clip.right[i - window] ** 2;
    if (energy > loudest) {
      loudest = energy;
      best = i - window / 2;
    }
  }
  return Math.max(0, best);
}

/** Adds `clip` into `bus`, starting at sample `at`. `pan` runs from -1 (left) to 1 (right). */
export function mix(bus: Clip, clip: Clip, at: number, gain = 1, pan = 0): void {
  const gains = [gain * Math.min(1, 1 - pan), gain * Math.min(1, 1 + pan)];
  for (const [c, x] of channels(clip).entries()) {
    const y = channels(bus)[c];
    const last = Math.min(x.length, y.length - at);
    for (let i = Math.max(0, -at); i < last; i++) y[at + i] += x[i] * gains[c];
  }
}

export type Ride = readonly (readonly [seconds: number, db: number])[];

/** A fader move: straight lines in decibels between the points. */
export function ride(clip: Clip, points: Ride): void {
  let k = 0;
  for (let i = 0; i < clip.left.length; i++) {
    const t = i / RATE;
    while (k < points.length - 2 && t >= points[k + 1][0]) k++;
    const [t0, db0] = points[k];
    const [t1, db1] = points[Math.min(k + 1, points.length - 1)];
    const u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    const gain = decibels(db0 + (db1 - db0) * u);
    clip.left[i] *= gain;
    clip.right[i] *= gain;
  }
}

/** Integrated loudness in LUFS (ITU-R BS.1770-4: K-weighting, 400 ms blocks, two gates). */
export function loudness(clip: Clip): number {
  const weighted: Clip = { left: clip.left.slice(), right: clip.right.slice() };
  biquad(weighted, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]);
  biquad(weighted, [1, -2, 1, -1.99004745483398, 0.99007225036621]);
  const block = 0.4 * RATE;
  const hop = block / 4;
  const powers: number[] = [];
  for (let start = 0; start + block <= clip.left.length; start += hop) {
    let sum = 0;
    for (const x of channels(weighted)) for (let i = start; i < start + block; i++) sum += x[i] * x[i];
    powers.push(sum / block);
  }
  const lufs = (power: number) => -0.691 + 10 * Math.log10(power);
  const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const audible = powers.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(audible)) - 10;
  return lufs(mean(audible.filter((p) => lufs(p) > gate)));
}

export interface Squeeze {
  /** dB above which the level is held back, and how many dB in give one dB out. */
  readonly threshold: number;
  readonly ratio: number;
  /** Seconds it takes to notice, and to let go. */
  readonly attack: number;
  readonly release: number;
  /** dB added afterwards. */
  readonly gain: number;
}

/** A compressor. It follows both channels as one, so the picture between the speakers stays where it is. */
export function compress(clip: Clip, { threshold, ratio, attack, release, gain: makeUp }: Squeeze): void {
  const notice = 1 - Math.exp(-1 / (attack * RATE));
  const letGo = 1 - Math.exp(-1 / (release * RATE));
  let power = 0;
  for (let i = 0; i < clip.left.length; i++) {
    const now = (clip.left[i] ** 2 + clip.right[i] ** 2) / 2;
    power += (now - power) * (now > power ? notice : letGo);
    const over = Math.max(0, 10 * Math.log10(power + 1e-12) - threshold);
    const gain = decibels(over / ratio - over + makeUp);
    clip.left[i] *= gain;
    clip.right[i] *= gain;
  }
}

/** Compresses only what lies above `hz`, where the S sounds are, and leaves the rest untouched. */
export function deess(clip: Clip, hz: number, squeeze: Squeeze): void {
  const high: Clip = { left: clip.left.slice(), right: clip.right.slice() };
  highpass(high, hz);
  mix(clip, high, 0, -1);
  compress(high, squeeze);
  mix(clip, high, 0);
}

/** A stretch of sound, in seconds, and how many dB to turn it down by above `hz`. */
export interface Softening {
  readonly from: number;
  readonly to: number;
  readonly hz: number;
  readonly db: number;
}

/** Does by hand what a de-esser cannot judge: turns down the top of one consonant. */
export function soften(clip: Clip, { from, to, hz, db }: Softening): void {
  const start = Math.round(from * RATE);
  const top = excerpt(clip, start, Math.round(to * RATE));
  highpass(top, hz);
  fade(top, 0.008, 0.008);
  mix(clip, top, start, decibels(-db) - 1);
}

export interface Duck {
  /** Reduction in dB while the key is present, and the key level (linear) that counts as present. */
  readonly depth: number;
  readonly threshold: number;
  readonly attack: number;
  readonly release: number;
}

/** Makes room for `key` by easing `clip` down while it sounds. */
export function duck(clip: Clip, key: Clip, { depth, threshold, attack, release }: Duck): void {
  const step = (seconds: number) => 1 - Math.exp(-1 / (seconds * RATE));
  const down = step(attack);
  const up = step(release);
  const follow = step(0.02);
  let power = 0;
  let amount = 0;
  for (let i = 0; i < clip.left.length; i++) {
    const v = (key.left[i] + key.right[i]) / 2;
    power += (v * v - power) * follow;
    const target = Math.sqrt(power) > threshold ? 1 : 0;
    amount += (target - amount) * (target > amount ? down : up);
    const gain = decibels(-depth * amount);
    clip.left[i] *= gain;
    clip.right[i] *= gain;
  }
}

/** A look-ahead limiter: the gain is already down when the peak arrives, then recovers over `release`. */
export function limit(clip: Clip, ceiling: number, lookahead = 0.004, release = 0.09): void {
  const ahead = Math.round(lookahead * RATE);
  const n = clip.left.length;
  const needed = new Float32Array(n + ahead).fill(1);
  for (let i = 0; i < n; i++) {
    const v = Math.max(Math.abs(clip.left[i]), Math.abs(clip.right[i]));
    if (v > ceiling) needed[i] = ceiling / v;
  }
  // The lowest gain needed within the look-ahead window, then a moving average of the same length to round the corners.
  const window: number[] = [];
  const held = new Float32Array(n + ahead);
  const recover = Math.exp(-1 / (release * RATE));
  let gain = 1;
  for (let i = n + ahead - 1; i >= 0; i--) {
    while (window.length > 0 && needed[window[window.length - 1]] >= needed[i]) window.pop();
    window.push(i);
    if (window[0] >= i + ahead) window.shift();
    held[i] = needed[window[0]];
  }
  for (let i = 0; i < held.length; i++) {
    gain = Math.min(held[i], 1 - (1 - gain) * recover);
    held[i] = gain;
  }
  let sum = ahead * held[0];
  const history = new Float32Array(ahead).fill(held[0]);
  for (let i = 0; i < n; i++) {
    sum += held[i] - history[i % ahead];
    history[i % ahead] = held[i];
    clip.left[i] *= sum / ahead;
    clip.right[i] *= sum / ahead;
  }
}

export interface Room {
  /** Seconds until the tail has dropped by 60 dB. */
  readonly seconds: number;
  /** The highs die first: above this they are gone sooner. */
  readonly damping: number;
}

/** Delay lines of a room, in samples. No two have a common divisor, so the echoes never pile up. */
const LINES = [1427, 1637, 1871, 2137, 2417, 2689, 3001, 3323];

/** The sound of a room around `clip`, without the clip itself: eight delay lines that feed one another. */
export function reverb(clip: Clip, { seconds, damping }: Room): Clip {
  const out = silence(clip.left.length);
  const lines = LINES.map((length) => ({
    buffer: new Float32Array(length),
    keep: 10 ** ((-3 * length) / (seconds * RATE)),
    low: 0,
  }));
  const dull = 1 - Math.exp((-2 * Math.PI * damping) / RATE);
  const taps = new Float32Array(LINES.length);
  for (let i = 0; i < clip.left.length; i++) {
    let sum = 0;
    lines.forEach((line, k) => {
      line.low += (line.buffer[i % line.buffer.length] - line.low) * dull;
      taps[k] = line.low * line.keep;
      sum += taps[k];
    });
    const shared = (2 * sum) / LINES.length;
    lines.forEach((line, k) => {
      line.buffer[i % line.buffer.length] = taps[k] - shared + (k % 2 ? clip.right[i] : clip.left[i]) * 0.5;
    });
    out.left[i] = taps[0] - taps[2] + taps[4] - taps[6];
    out.right[i] = taps[1] - taps[3] + taps[5] - taps[7];
  }
  return out;
}
