/** The light around the phone: one large soft lamp beside the camera, a small bright one above it, a dim room and a bright ceiling. */
import { progress } from "../engine/ease.ts";
import type { Room } from "../render3d/picture3d.ts";

const lobe = (x: number, y: number, z: number, [ax, ay, az]: readonly [number, number, number], tight: number): number =>
  Math.max(0, x * ax + y * ay + z * az) ** tight;

/** The lamp, to the right of the camera and a little above it. */
const LAMP = [0.29, -0.15, -0.945] as const;

export const ROOM: Room = {
  ambient: (x, y, z, out) => {
    const level = 0.13 + 0.68 * Math.max(0, -z) + 0.2 * Math.max(-0.5, x) + 0.75 * Math.max(-0.2, -y) + 0.3 * lobe(x, y, z, LAMP, 26);
    // The left of the room lies in the dark, and so does the floor.
    out[0] = out[1] = out[2] = Math.max(0.03, level * (1 - 0.45 * progress(-x, 0.6, 0.9)) * (1 - 0.5 * progress(y, 0.5, 0.9)));
  },
  surroundings: (x, y, z, blur, out) => {
    const soft = 1 - blur;
    const above = lobe(x, y, z, [0.12, -0.98, -0.14], 3 + 10 * soft);
    const camera = lobe(x, y, z, [0, -0.1, -0.995], 4 + 6 * soft);
    const behind = lobe(x, y, z, [0.64, 0, 0.77], 5 + 6 * soft);
    const lamp = lobe(x, y, z, [0.52, -0.28, -0.8], 8 + 24 * soft);
    // A pink sheen on the side of the phone for a few frames, as it swings past.
    const bulb = lobe(x, y, z, [0.42, -0.6, -0.68], 12 + 40 * soft);
    const level = 0.34 * (1 - 0.4 * progress(z, 0.3, 0.9)) + 2.6 * above + 0.45 * camera + 2 * lamp + 0.7 * behind + 38 * soft ** 3 * bulb;
    out[0] = level;
    out[1] = level * 0.98;
    out[2] = level * 0.95;
  },
  occlusion: { strength: 1, reach: 3 },
};
