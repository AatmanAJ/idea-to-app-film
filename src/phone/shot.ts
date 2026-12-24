/** Films the phone: takes its pose from the track, paints it with motion blur, and lays it over the picture. */
import hazeData from "../tracks/haze.json" with { type: "json" };
import trackData from "../tracks/phone.json" with { type: "json" };
import { lerp, progress } from "../engine/ease.ts";
import { platform } from "../engine/platform.ts";
import { onSheet } from "../engine/sheets.ts";
import { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import type { Camera } from "../render3d/camera.ts";
import { Picture3d } from "../render3d/picture3d.ts";
import type { Frame } from "../render3d/vector.ts";
import { buildPhone } from "./case.ts";
import { materialsWith, type Display } from "./palette.ts";
import { ROOM } from "./room.ts";
import { drawScreen, GLASS_HEIGHT, GLASS_WIDTH } from "./screen.ts";

const tracks = new Tracks(trackData);
/** The phone comes out of a pink haze: how much of it is there, and what the haze does to each of its colours. */
const haze = new Tracks(hazeData);
const phone = buildPhone();

/** x right, y down, z into the picture; the lens is the one the original was filmed with. */
const CAMERA: Camera = { eye: [0, 0, 0], right: [1, 0, 0], up: [0, -1, 0], forward: [0, 0, 1], focal: 1.584 };

/** The part of a frame's time that the shutter stays open. */
const SHUTTER = 0.3;

const DEGREES = Math.PI / 180;

/** Turned about y, then x, then z, all in degrees. */
function poseAt(frame: number): Frame {
  const at = (channel: string): number => tracks.at(channel, frame);
  const [yaw, pitch, roll] = [at("yaw") * DEGREES, at("pitch") * DEGREES, at("roll") * DEGREES];
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return {
    o: [at("x"), at("y"), at("z")],
    x: [cy * cr + sy * sp * sr, cp * sr, cy * sp * sr - sy * cr],
    y: [sy * sp * cr - cy * sr, cp * cr, sy * sr + cy * sp * cr],
    z: [sy * cp, -sp, cy * cp],
  };
}

/** How many pictures one exposure needs: one while the phone barely moves, more the faster it turns. */
function exposures(frame: number): number {
  const turn = Math.abs(tracks.at("yaw", frame + 0.5) - tracks.at("yaw", frame - 0.5));
  return turn < 1.6 ? 1 : turn < 5 ? 3 : 5;
}

export function paintPhone(stage: Stage, frame: number): void {
  const presence = haze.at("presence", frame);
  if (presence <= 0) return;
  const { width, height } = stage.ctx.canvas;
  const materials = materialsWith(displayAt(frame, stage.scale));
  const { picture, sheet } = darkroom(width, height);
  const count = exposures(frame);
  const light = new Float32Array(width * height * 4);
  for (let i = 0; i < count; i++) {
    const pose = poseAt(frame + ((i + 0.5) / count - 0.5) * SHUTTER);
    const shot = picture.render(CAMERA, [{ mesh: phone, frame: pose }], materials, ROOM);
    for (let p = 0; p < shot.length; p += 4) {
      const cover = shot[p + 3];
      if (!cover) continue;
      light[p] += shot[p] * cover;
      light[p + 1] += shot[p + 1] * cover;
      light[p + 2] += shot[p + 2] * cover;
      light[p + 3] += cover;
    }
  }

  const image = stage.ctx.createImageData(width, height);
  const { data } = image;
  const gain = haze.group("gain", ["r", "g", "b"], frame);
  const lift = haze.group("lift", ["r", "g", "b"], frame);
  for (let p = 0; p < data.length; p += 4) {
    const cover = light[p + 3];
    if (!cover) continue;
    const [r, g, b] = [light[p] / cover, light[p + 1] / cover, light[p + 2] / cover];
    // What is white shines through the haze.
    const bright = progress(Math.min(r, g, b), 120, 195);
    data[p] = lerp(r * gain.r + lift.r, r, bright);
    data[p + 1] = lerp(g * gain.g + lift.g, g, bright);
    data[p + 2] = lerp(b * gain.b + lift.b, b, bright);
    data[p + 3] = cover / count;
  }
  sheet.putImageData(image, 0, 0);
  stage.faded(presence, () => stage.ctx.drawImage(sheet.canvas, 0, 0, width / stage.scale, height / stage.scale));
}

let kept: { readonly picture: Picture3d; readonly sheet: CanvasRenderingContext2D } | undefined;

/** The renderer and the sheet its pictures go on are large, so one pair is kept for as long as the size stays the same. */
function darkroom(width: number, height: number): NonNullable<typeof kept> {
  if (kept?.picture.width !== width || kept.picture.height !== height) {
    kept = { picture: new Picture3d(width, height), sheet: platform().canvas(width, height).getContext("2d")! };
  }
  return kept;
}

/** What is on the glass, drawn a little finer than it will be seen. */
function displayAt(frame: number, scale: number): Display {
  const zoom = 1.25 * scale;
  const [width, height] = [Math.round(GLASS_WIDTH * zoom), Math.round(GLASS_HEIGHT * zoom)];
  return onSheet(width, height, (ctx) => {
    ctx.scale(zoom, zoom);
    drawScreen(new Stage(ctx), frame);
    return { pixels: ctx.getImageData(0, 0, width, height).data, width, height };
  });
}
