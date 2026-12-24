# idea-to-app-film

![Nine frames from the film](docs/preview.png)

An 8-second launch film rendered entirely from TypeScript: 468 frames at 1920x1080 and 60 fps, plus its soundtrack, from
one command. A question flies in, a prompt types itself, a button floods the screen with red, a phone in a Christmas case
turns round in the snow, and four petals close into a logo. No video footage, 3D package or After Effects project went
into it. Every frame is a pure function of its number.

https://github.com/user-attachments/assets/b5198825-b09d-4953-ac68-6bd2a300407a

Fork it and make it yours. If you are a coding agent, start with [AGENTS.md](AGENTS.md).

It is a study: a shot-for-shot recreation in code of a short film for Appy Pie's app builder, made to learn how that film
moves. It is unofficial, and not affiliated with or endorsed by Appy Pie. The names, logos and design that appear in it
belong to their owners. If you build on it, swap in your own brand (see [Licences](#licences)).

## Build it

You need Node 22.18 or newer and `ffmpeg` with libx264 on your `PATH`.

```sh
npm install
npm run build        # picture + sound -> out/idea-to-app-film.mp4
```

Rendering uses every core but one and no GPU. On 16 vCPUs the picture takes about a minute. `npm run render -- --scale 2`
makes the same film in 4K, `--scale 0.5` a quick look; the coordinates do not change.

| Command | What it does |
| --- | --- |
| `npm run dev` | Plays the film live in the browser, with a scrubber. Space plays, the arrow keys step a frame. |
| `npm run still -- 40 200 384` | Renders single frames to PNG. |
| `npm run render -- --from 179 --to 279` | Renders a range. |
| `npm run sound -- --stems` | Mixes the soundtrack, and writes narration, music and effects separately. |
| `npm run sound -- --music track.mp3` | Mixes it with your own music. |
| `npm run mux` | Joins the picture and the soundtrack again, without rendering. |
| `npm run sheet` | Makes a timecoded contact sheet from the finished MP4. |
| `npm run preview` | Paints the picture at the top of this page. |
| `npm test` and `npm run typecheck` | The checks. |

## How it works

```
src/film.ts        the running order: which scene owns which frames
src/scenes/        one module per scene, each exporting draw(stage, frame), and what they share
src/phone/         the phone: its case, its screens, the light around it
src/render3d/      a small 3D renderer: meshes, visibility, materials
src/tracks/        keyframes as JSON: positions, sizes, colours
src/engine/        the 2D side: stage, type, tracks, motion blur, the lens
src/sound/         the soundtrack as data, and the mixer that plays it
src/cli/           render, sound, mux, still, sheet, preview, compare
web/               the browser player
```

**Picture.** `Stage` is a thin layer over Canvas 2D that draws shapes and glyph outlines in film pixels, whatever the
output size. The same code paints to Skia in Node and to a `<canvas>` in the browser.

**Motion blur.** [`src/engine/shutter.ts`](src/engine/shutter.ts) opens a shutter: it paints the scene at several instants
between two frames, as many as the movement needs, and averages them. The two fastest cuts are smeared sideways by
[`src/engine/smear.ts`](src/engine/smear.ts), where bright counts for more than dark, so white letters stay white.

**The phone.** [`src/phone/case.ts`](src/phone/case.ts) builds the body from rounded outlines with depth, and
[`ornaments.ts`](src/phone/ornaments.ts) bends the gold ribbon on its back into a tree. [`src/render3d`](src/render3d) is
a renderer in plain TypeScript: it finds what every pixel sees and lights it once from the room around it. The app on the
screen is drawn with the same `Stage` as everything else, then mapped onto the glass.

**Time.** A scene gets the absolute frame number and nothing else. There is no clock, no state carried between frames,
and every random choice comes from a fixed seed. Workers can therefore paint frames in any order, and a frame rendered
alone is identical to the same frame in the full film. `npm test` checks that.

**Sound.** The soundtrack is three tables:

- [`src/sound/narration.ts`](src/sound/narration.ts): the voice, phrase by phrase, cut from six takes.
- [`src/sound/score.ts`](src/sound/score.ts): the music, an original score written as rows of sixteenths
  (`"d1 = c1! = . . c1 ="`) at 98 BPM. A small sampler plays it on the instruments in
  [`src/sound/instruments.ts`](src/sound/instruments.ts).
- [`src/sound/effects.ts`](src/sound/effects.ts): every effect, by film second. The mixer finds the transient in the
  recording and puts that sample on the cue, not the start of the file.

No sound is synthesised by the code. The keys are a laptop's, the click is a mouse's, the wind is wind, and the breath
before the button is a bell tree played backwards. The bass and the pad are recordings of two old synthesizers. The film
is mastered at about -12 LUFS.

**Encoding.** RGB is converted to limited-range BT.709 and tagged as such, and a failed or short encode stops the build.

## Change it

- **Words and timing** live in the scene modules, as plain data near the top of each file.
- **The prompt** is `LETTERS` in [`src/scenes/prompt.ts`](src/scenes/prompt.ts), and `TYPED` says when each key goes down.
- **The apps** on the phone are in [`src/phone/screen.ts`](src/phone/screen.ts) while it turns, and in
  [`src/phone/app.ts`](src/phone/app.ts) when the app is ready.
- **Music** is in [`src/sound/score.ts`](src/sound/score.ts), in a notation explained at the top of the file.
- **Moves** are in `src/tracks/*.json`, as `[frame, value]` pairs per channel.
- **A new scene** is a module with `draw(stage, frame)` and one line in [`src/film.ts`](src/film.ts).

`src/cli/compare.ts` puts any frame next to a reference frame with an amplified difference and a mean error, which is
how the layout here was checked. It needs a folder of reference frames that you supply; none are included.

## Licences

| What | Licence |
| --- | --- |
| Code, and the score in `src/sound/score.ts` | [MIT](LICENSE) |
| Fonts in `assets/fonts` | SIL Open Font License 1.1, texts alongside. They are cut-down versions of Inter and Arimo built by [`tools/build_fonts.py`](tools/build_fonts.py). |
| Sound effects in `audio/effects` | CC0 1.0, credited one by one in [`audio/CREDITS.md`](audio/CREDITS.md) |
| Instruments in `audio/instruments` | CC0 1.0, from the libraries credited in [`audio/CREDITS.md`](audio/CREDITS.md) |
| Narration in `audio/voice` | A stock voice generated with ElevenLabs through Higgsfield, not MIT. The terms are in [`audio/CREDITS.md`](audio/CREDITS.md). |
| `docs/preview.png` and the video | Here to show the film, not MIT: they carry the names and design described below |

The MIT licence covers the code. It does not cover the Appy Pie name and logo, or the design of the original film, whose
layout, timing and colours were measured from it.
