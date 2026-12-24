# Working on this film

An 8-second film drawn by TypeScript on Canvas 2D: 468 frames, 1920x1080, 60 fps. `README.md` explains how it works.
This file is what you need to change it safely.

## Set up

```sh
npm install          # Node 22.18+; ffmpeg with libx264 on PATH
npm run build        # out/idea-to-app-film.mp4
```

Node runs the TypeScript directly, so there is no compile step. Run everything from the repository root.

## Look at what you change

You cannot judge a frame from its code. Render it and open the image.

```sh
npm run still -- 40 200 384              # out/stills/00040.png ... at full size
npm run still -- 179:279:10 --scale 0.5  # every 10th frame from 179 up to 279
npm run render -- --from 319 --to 468    # out/picture.mp4 with only those frames
npm run build && npm run sheet           # the whole film, then five frames a second on out/contact-sheet.jpg
```

At 60 fps a cut or a flash lasts one frame. Check both sides of every cut: the last frame of one scene and the first of
the next. Fast frames look soft on their own because they carry motion blur.

Sound is the same. `npm run sound -- --stems` writes the mix and each stem to `out/audio/` in seconds and prints their
loudness. Listen to them, or give them to a model that can hear; do not describe a sound you have not checked.

Before you call a change done: `npm run typecheck`, `npm test`, `npm run build`. CI runs the same, at half the size.

## Where things are

| To change | Go to |
| --- | --- |
| Which scene owns which frames, the film's length | `src/film.ts` |
| Words, timing and layout of a shot | the scene in `src/scenes/`, as data near the top of the file |
| An animated position, size or colour | `src/tracks/<scene>.json`: `[frame, value]` pairs per channel |
| What is typed into the prompt | `LETTERS` and `TYPED` in `src/scenes/prompt.ts`, and `KEYS` in `src/sound/effects.ts` |
| The logo | `src/scenes/mark.ts` (its shape), `src/scenes/logo.ts` (how it comes together) |
| The phone's body and the gold tree | `src/phone/case.ts`, `src/phone/ornaments.ts`, colours in `src/phone/palette.ts` |
| The apps on its screen | `src/phone/screen.ts` (while it turns), `src/phone/app.ts` (when the app is ready) |
| How the phone moves, and its light | `src/tracks/phone.json`, `src/phone/room.ts` |
| Motion blur and the lens | `src/engine/shutter.ts`, `smear.ts`, `lens.ts` |
| Fonts | `src/engine/type.ts`, `assets/fonts/`, `tools/build_fonts.py` |
| The narration | `src/sound/narration.ts` and `audio/voice/` |
| Sound effects | `src/sound/effects.ts` (cues, by second) and `recordings.ts` (files and takes) |
| The music's notes | `src/sound/score.ts`: lines in sixteenths, counted from the drop; the notation is at the top |
| The band: levels, tone, samples | `src/sound/instruments.ts` and `audio/instruments/` |

## Rules the code depends on

- **A frame depends on its number only.** `draw` gets the absolute film frame. No clock, no `Math.random` (use
  `src/engine/random.ts` with a fixed seed), and nothing remembered from the last frame: workers paint out of order.
- **Everything is absolute frames.** Moving a scene in `film.ts` does not move the numbers inside it or in its track.
  Shift all of them together, and its sound cues with them.
- **Sound is in film seconds**: frame `f` is second `f / 60`. The mixer puts a recording's transient on the cue.
- **Music is counted from the drop** at 4.671 s, where the phone shows its front. A step is a sixteenth, 0.153 s, and
  steps before the drop are negative.
- **Draw through `Stage`.** Coordinates are 1920x1080 film pixels whatever the scale.
- Scenes run in Node and in the browser: no Node imports outside `src/cli`, `src/sound` and `src/engine/node.ts`. What
  the two do differently goes through `src/engine/platform.ts`.
- `out/` is generated. Do not commit it.

## Make it your own film

1. Replace the brand first. The Appy Pie name and logo are not covered by the licence: `grep -rni "appy pie" src` finds
   the words, `src/scenes/mark.ts` draws the logo, and the voice says the name.
2. Record your own narration, put the takes in `audio/voice/`, and cut them in `src/sound/narration.ts`.
3. Write your own prompt in `src/scenes/prompt.ts` and your own app in `src/phone/`.
4. Keep, cut or reorder scenes in `src/film.ts`, then update `FRAMES`.
5. Rewrite the score in `src/sound/score.ts`, or bring a track: `npm run sound -- --music track.mp3 && npm run mux`.
6. Credit any recording you add in `audio/CREDITS.md`, with its licence. Do not add one you may not redistribute.
