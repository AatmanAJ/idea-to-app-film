/** Small wrappers around the ffmpeg binaries. Every failure throws: a bad encode never passes for a finished one. */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import type { Writable } from "node:stream";
import { FPS } from "../film.ts";

/** Converts full-range RGB to tagged, limited-range BT.709, the way players expect it. */
const BT709 = [
  "-vf",
  "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p," +
    "setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
];

export interface Encoder {
  readonly stdin: Writable;
  /** Resolves when ffmpeg exits cleanly, rejects otherwise. */
  readonly finished: Promise<void>;
}

const exitOf = (child: ChildProcess): Promise<void> =>
  new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });

/** An H.264 encoder that takes raw RGBA frames on stdin. */
export function openEncoder(file: string, width: number, height: number): Encoder {
  const child = spawn(
    "ffmpeg",
    [
      "-v", "error", "-xerror", "-y",
      "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${width}x${height}`, "-framerate", String(FPS), "-i", "-",
      ...BT709,
      "-c:v", "libx264", "-preset", "medium", "-tune", "animation", "-crf", "14", "-g", String(FPS * 2),
      "-movflags", "+faststart", file,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  return { stdin: child.stdin!, finished: exitOf(child) };
}

export const ffmpeg = (...args: string[]): void => {
  execFileSync("ffmpeg", ["-v", "error", "-xerror", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"] });
};

export function countFrames(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-count_packets",
    "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", file,
  ]);
  return Number.parseInt(out.toString(), 10);
}
