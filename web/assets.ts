/** The browser's half of engine/node.ts: canvases from the page, fonts over HTTP. */
import { installPlatform } from "../src/engine/platform.ts";
import { FONT_FILES, registerFont, type FontName } from "../src/engine/type.ts";

export async function loadAssets(): Promise<void> {
  installPlatform({
    canvas: (width, height) => Object.assign(document.createElement("canvas"), { width, height }),
    path: (data) => new Path2D(data),
  });
  await Promise.all(
    Object.entries(FONT_FILES).map(async ([name, file]) => {
      registerFont(name as FontName, await (await fetch(`/assets/fonts/${file}`)).arrayBuffer());
    }),
  );
}
