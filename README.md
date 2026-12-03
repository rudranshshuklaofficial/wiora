# Wiora mascot

A small character for apps and bots, in two styles: **pixel** and **smooth** (vector, made for mobile apps). Both are drawn entirely in code as SVG, with no image files, and share the same looks, moods and moves. It has:

- **16,320 looks**, built from 8 body shapes, 17 things on top, 24 colour sets and 5 face patterns
- **14 moods** (how the face looks)
- **19 moves** (what the body does)

Every look works with every mood and every move.

This repo holds both components and a demo page that shows all of it. The **Pixel / Smooth** switch at the top of the page swaps every mascot on the page (it is remembered in the browser).

## Run it

You need Node 22 or newer and pnpm.

```bash
pnpm install
pnpm dev        # demo page at http://localhost:5180
pnpm test       # checks every look fits on the canvas, every skin is complete, every pose works
pnpm build      # typecheck and build the demo into dist/
```

The demo page has three tabs:

- **Moves and moods**: every move and mood in the look you picked, a walking track, sample combos and sizes.
- **Looks**: build a look from parts in the app colours (with an outline), or browse random ones.
- **Alternative**: the same parts in warm acorn colours, with no outline.

Use the **Current look** id shown next to the tabs to save a look you like.

## Files

| File | What it holds |
|---|---|
| `src/mascot/Acorn.tsx` | The React component. Runs the frame clock, blinks, follows the cursor and draws the SVG. |
| `src/mascot/render.ts` | Draws one frame as plain data (colour plus pixel runs), finds how long a move takes to loop, and builds a full loop of frames. Used by the component and by downloads. |
| `src/mascot/export.ts` | Turns frames into files: SVG, animated SVG, PNG, sprite sheet, GIF, Lottie JSON and a zip of SVG frames. No extra packages. |
| `src/mascot/looks.ts` | Looks: skins (colours), body shapes, toppers, patterns, look ids, random looks, and building the body. |
| `src/mascot/poses.ts` | Moods and moves: what the face and body do on each frame. |
| `src/mascot/pixels.ts` | The pixel parts: effect colours, eyes, mouths, feet, arms and effects (Z's, hearts, laptop...). |
| `src/mascot/index.ts` | Everything you import from outside. |
| `src/mascot/mascot.test.ts`, `src/mascot/export.test.ts` | Tests. |
| `src/mascot/smooth/geom.ts` | Smooth: a small vector toolkit (bezier contours stored the Lottie way, matrices, ellipses, rounded rects, hearts, stars). |
| `src/mascot/smooth/motion.ts` | Smooth: moods and moves as functions of time in seconds, easing, loop lengths, blending between poses. |
| `src/mascot/smooth/draw.ts` | Smooth: draws a pose as shapes. Body shapes, toppers, face, arms, feet and effects. |
| `src/mascot/smooth/SmoothAcorn.tsx` | Smooth: the React component. |
| `src/mascot/smooth/export.ts` | Smooth: SVG, PNG, animated SVG, frame zip, sprite sheet and Lottie. |
| `src/mascot/smooth/smooth.test.ts` | Smooth: tests. |
| `src/gallery/Gallery.tsx` | The demo page. |
| `src/gallery/ExportPanel.tsx` | The download panel: hold a pose, step frames, pick a format. |

The mascot needs only `react` and `motion`; `motion` is used for `useReducedMotion`. Tailwind is used by the demo page only.

## Use it

```tsx
import { Acorn, parseLookId } from "./mascot";

<Acorn />                                                    // default: ink acorn, happy, idle
<Acorn mood="love" action="wave" size={156} />
<Acorn look={{ shape: "drop", top: "bunny", skin: "lilac", pattern: "spots" }} action="dance" />
<Acorn look={parseLookId("round.acorn.classic.none")!} action="typing" />
```

### Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `look` | `AcornLook` | `DEFAULT_LOOK` (`round.acorn.ink.none`) | Shape, topper, colours and pattern. |
| `mood` | `AcornMood` | `"happy"` | The face. |
| `action` | `AcornAction` | `"idle"` | The move. |
| `size` | `number` | `104` | Width in CSS pixels. Height is `size × 22 / 26`. Use a multiple of 26 (26, 52, 78, 104, 156, 260...) so every pixel stays square and sharp. |
| `interactive` | `boolean` | `true` | Click to jump. In `idle`, the eyes follow the cursor left and right. |
| `facing` | `"left" \| "right"` | `"right"` | Mirror it, for example when walking left. |
| `className` | `string` | | Passed to the `<svg>`. |
| `frame` | `number` | | Hold this frame of the move (10 a second, counted from the start). Stops the clock, random blinks, cursor follow and click to jump. |

### Built-in behaviour

- 10 frames a second.
- A random blink every 2.5 to 5 seconds, on top of any move.
- With "reduce motion" turned on in the system settings, it holds still and only blinks.
- It has `role="img"` and an `aria-label` like "Acorn mascot, happy, wave".

## Looks

A look is four parts. Each look has a short id, `shape.top.skin.pattern`, for example `pear.bunny.lilac.spots`. Save the id to remember a user's or a bot's look.

```ts
import { lookId, parseLookId, randomLooks, ALT_SKIN_IDS } from "./mascot";

lookId({ shape: "egg", top: "halo", skin: "berry", pattern: "none" }); // "egg.halo.berry.none"
parseLookId("egg.halo.berry.none");  // the look, or null if any part is unknown
randomLooks(42, 10);                 // 10 looks in the app colours; the same seed gives the same looks
randomLooks(42, 10, ALT_SKIN_IDS);   // 10 looks in the warm colours
```

### Shapes (8)

| id | Label | Notes |
|---|---|---|
| `round` | Round | The original acorn body. |
| `cube` | Cube | Straight sides. |
| `wide` | Wide | One pixel wider each side. |
| `pear` | Pear | Narrow top, wide bottom. |
| `egg` | Egg | Narrow top and bottom. |
| `drop` | Drop | A water drop. A one-pixel tip rises above the head, with a thin neck, round sides and a shine. |
| `bean` | Bean | Slightly lopsided. |
| `ghost` | Ghost | Wavy bottom edge and no feet. |

### On top (17)

`acorn` Acorn cap, `beanie` Beanie, `sprout` Sprout, `cat` Cat ears, `bunny` Bunny ears, `antenna` Antennas, `crown` Crown, `horns` Horns, `mushroom` Mushroom, `hair` Hair, `party` Party hat, `headphones` Headphones, `leaf` Leaf, `halo` Halo, `propeller` Propeller, `bow` Bow, `none` Nothing.

### Patterns (5)

| id | Label | What it adds |
|---|---|---|
| `none` | Plain | Just the cheeks. |
| `muzzle` | Muzzle | A light patch around the mouth. |
| `spots` | Spots | Darker spots on the body. |
| `blush` | Big blush | Bigger cheeks. |
| `freckles` | Freckles | Freckles under the eyes. |

### Colour sets (24)

There are two groups.

**App colours, with an outline** (`SKIN_IDS`, 13 sets, the Looks tab). The default is `ink`. Ink, Navy, Moss, Berry, Ember and Sky come from the app's design colours.

| id | Body `B` | Cap `C` | Cap stripe `c` | Outline `o` |
|---|---|---|---|---|
| `ink` | `#f4f0e8` | `#22252b` | `#3e5aa2` | `#22252b` |
| `navy` | `#e5edff` | `#3e5aa2` | `#6b81b9` | `#1e2b52` |
| `moss` | `#d4e6c9` | `#275b2a` | `#3f7a42` | `#163418` |
| `berry` | `#f5dde0` | `#5b2729` | `#87312e` | `#2e1314` |
| `ember` | `#ffe6dc` | `#b00b05` | `#d1372f` | `#4a0502` |
| `sky` | `#ddecff` | `#2974d4` | `#8fc0ff` | `#133a6d` |
| `slate` | `#dde1e7` | `#4a5160` | `#737b8c` | `#1f232a` |
| `lilac` | `#ece4fa` | `#6c4fa3` | `#8f76c2` | `#33244f` |
| `mint` | `#d8f3ec` | `#1f7a6b` | `#3aa592` | `#0e3b33` |
| `sun` | `#fff2cc` | `#c98a12` | `#e8b040` | `#4d3406` |
| `snow` | `#ffffff` | `#8e97aa` | `#c3cad7` | `#3a4050` |
| `cocoa` | `#c9ab92` | `#3b2a22` | `#5c4436` | `#1d1410` |
| `night` | `#30364f` | `#0f1220` | `#3e5aa2` | `#0a0c16` |

`night` is the only dark body, so its eyes and mouth are light (`#e5edff`).

**Warm acorn colours, no outline** (`ALT_SKIN_IDS`, 11 sets, the Alternative tab). The default is `classic`, the first pixel acorn. These sets have `flat: true`, which turns the outline off.

| id | Body `B` | Body shade `b` | Cap `C` | Cap stripe `c` |
|---|---|---|---|---|
| `classic` | `#d98643` | `#b96a30` | `#7a4524` | `#9c5d31` |
| `caramel` | `#e0a15e` | `#c2843f` | `#6b4226` | `#8c5a35` |
| `pumpkin` | `#ec8a3a` | `#cc6e24` | `#5d3a1a` | `#7c5226` |
| `chestnut` | `#b8693a` | `#97532a` | `#4a2a18` | `#6a3d23` |
| `honey` | `#e8b25a` | `#cb943e` | `#7a5320` | `#9c6f2e` |
| `maple` | `#d9653f` | `#b8502e` | `#6e2a1c` | `#923b28` |
| `toffee` | `#c98e5e` | `#ab7448` | `#5b3b2a` | `#7a5440` |
| `peach` | `#f2a874` | `#d98b56` | `#8a4f2e` | `#ad6a43` |
| `cinnamon` | `#c7713e` | `#a85b2d` | `#5e2f1c` | `#7f4329` |
| `ginger` | `#e3874a` | `#c46e33` | `#3e2a1e` | `#5a4030` |
| `unripe` | `#a8b05a` | `#8a9244` | `#5a4a22` | `#78652f` |

The full values for every set are in `SKINS` in `src/mascot/looks.ts`.

### Colour keys

Every pixel has a one-letter colour key.

**Skin keys** are set by each colour set:

| Key | Used for |
|---|---|
| `B` | Body |
| `b` | Body shade and feet |
| `k` | Light patch (muzzle, beanie pompom, drop shine) |
| `C` | Cap or topper main colour, ear outer |
| `c` | Cap stripe or highlight |
| `s` | Stem |
| `h` | Hands |
| `p` | Cheeks |
| `E` | Eyes |
| `W` | Eye shine |
| `m` | Mouth |
| `o` | Outline (not drawn when the set has `flat: true`) |

**Effect keys** are the same in every colour set (`FX` in `src/mascot/pixels.ts`):

| Key | Colour | Used for |
|---|---|---|
| `K` | `#1b1d24` | Ink for thought clouds, "?", music notes |
| `r` | `#d9524f` | Tongue |
| `R` | `#d6423f` | Hearts, "!", bows, crown gems |
| `y` | `#f2b632` | Sparkles, stars, crown, halo, lightbulb |
| `d` | `#7cc6f2` | Sweat, tears |
| `z` | `#2974d4` | Z's, floating code symbols |
| `g` | `#b9b2a8` | Dust, steam, speed lines, wave marks |
| `w` | `#ffffff` | Cloud fill, mushroom spots, laptop logo glow |
| `L` | `#5d6470` | Laptop lid |
| `l` | `#9aa3ae` | Laptop deck, lightbulb base |
| `f` | `#2f6b33` | Leaf and sprout stem |
| `F` | `#5fae5a` | Leaf |
| `n` | `#efe6d2` | Horns |
| `q` | `#f2a7b5` | Inside of ears |
| `a` | `#2974d4` | Propeller blade |

## Moods (14)

| id | Face |
|---|---|
| `happy` | Open eyes, smile |
| `joy` | ^ ^ eyes, grin |
| `excited` | Big eyes, grin, sparkles |
| `surprised` | Big eyes, "o" mouth, "!" |
| `thinking` | Looks up and to the side, flat mouth |
| `working` | Focused eyes, flat mouth, sweat drop |
| `sleepy` | Eyes mostly shut, Z's |
| `sad` | Sad brows, frown, tears |
| `angry` | Angry brows, frown, steam |
| `confused` | One big eye and one small, wavy mouth, "?" |
| `love` | Heart eyes, smile, floating hearts |
| `dizzy` | Eye shine circles round, wavy mouth, stars |
| `wink` | One eye shut, smile |
| `scared` | Big eyes, wavy mouth, sweat drop |

## Moves (19)

| id | Label | What happens |
|---|---|---|
| `idle` | Idle | Breathes, blinks, eyes follow your cursor. |
| `blink` | Blinking | Quick double blinks. |
| `walk` | Walking | Four-step cycle: one foot lifts while the other is planted. The body dips on each step, and the arms swing. Looks ahead with an occasional glance at you. |
| `run` | Running | Four-beat stride with a moment in the air. The back foot kicks up, the arms pump, and dust and speed lines trail behind. |
| `jump` | Jumping | Crouch, up, land with dust. |
| `wave` | Waving | 4 seconds: the arm rises in two steps and the hand waves out and back four times with motion marks. Then it lowers the arm and rests. |
| `celebrate` | Celebrating | Arms up, hops, sparkles. |
| `dance` | Dancing | Sways side to side with music notes. |
| `ponder` | Thinking | About 4.5 seconds: hand on chin while puffs rise into a cloud with bouncing dots. Then a lightbulb, wide eyes, a hop and a raised finger. |
| `talk` | Talking | Mouth moves, hand gestures. |
| `typing` | Typing | 6 seconds behind a laptop: uneven typing with floating code symbols, a pause to think, more typing, then a big Enter and a happy reaction. |
| `nod` | Nodding | Yes. |
| `shake` | Head shake | No. |
| `lookAround` | Looking around | Left, right, up. |
| `float` | Floating | Hovers up and down. |
| `spin` | Turning | Turns to face the other way. |
| `shiver` | Shivering | Hugs itself and shakes. |
| `peek` | Peeking | Pops up from below, looks around, hides. |
| `sleep` | Sleeping | Eyes shut, Z's float up. |

A move can change the face. For example, `ponder` sets its own mouth and `typing` lowers the lids. Anything a move leaves alone comes from the mood.

## Smooth version (for mobile apps)

The smooth mascot is a vector redraw of the same character: same shapes, toppers, colour sets, patterns, face, moods and moves, with rounded shapes, soft shading and smooth motion at up to 60 frames a second. The pixel version is unchanged.

```tsx
import { SmoothAcorn, parseLookId } from "./mascot";

<SmoothAcorn />
<SmoothAcorn mood="love" action="wave" size={200} />
<SmoothAcorn look={parseLookId("drop.bunny.lilac.spots")!} action="dance" />
<SmoothAcorn action="typing" time={4.7} />        // hold one moment
```

| Prop | Type | Default | What it does |
|---|---|---|---|
| `look`, `mood`, `action`, `facing`, `className` | | | Same as the pixel `Acorn`. |
| `size` | `number` | `104` | Width in CSS pixels. Any size works, it is vector. |
| `interactive` | `boolean` | `true` | Eyes follow the pointer or finger. A tap or click plays a jump. |
| `time` | `number` | | Hold this moment, in seconds from the start of the move. Stops the clock, blinks and tracking. |
| `fps` | `number` | `60` | Frames a second. The demo uses 30 for small tiles. |

**Drawing.** The canvas is 260 x 220, ten units per pixel of the pixel version, so both line up. Body centre is x 130, feet rest on y 203, eyes at x 100 and 160 on y 160, mouth at y 181. Each shape is outlined in the skin's `o` colour (skins with `flat` have no outline). The outline sits under the fill (`paint-order="stroke"`), so stroke widths in the code are twice what you see. The body is drawn twice: the full shape in the shade colour `b`, then a slightly smaller copy in `B` shifted up and left, which leaves a soft shade on the lower right. A `k` highlight sits top left.

**Motion.** Based on the ideas in the agentiquette guide (agentiquette.dev): each move is a short story with beats (wind up, act, settle), few parts move at once, and the eyes, face and topper track together. The guide gives no exact numbers, so these timings are our own:

- **Tracking:** in Idle the eyes follow the pointer, with a dead zone of 8% of the reach so small moves do nothing, eased toward the target (about 10 per second). For depth, the eyes move up to 5 units, the face 3 and the topper 1.5.
- **Blinks:** every 2.5 to 5.5 seconds; close in 70 ms, hold 40 ms, open in 130 ms; one in five is a double blink.
- **Breathing:** Idle grows about 1% taller every 3.2 seconds.
- **Squash and stretch:** height changes keep the volume (width grows when height shrinks), around the feet.
- **Changes:** a new mood or move starts from its first beat and blends out of the old pose over 280 ms.
- **Tap:** plays a jump (crouch, launch, hang, land with a wobble) on top of the current move.
- **Loops:** every move loops in whole cycles of at least 4 seconds (walk 0.8 s steps, wave 4 s, typing 6 s, ponder 4.6 s).
- **Reduced motion:** holds still and only blinks.
- Off-screen mascots stop animating, and all mascots share one animation clock.

**Downloads.** With **Smooth** picked, the Download panel saves smooth files: SVG, copied SVG and PNG (260 to 4160 px wide) for one moment, and Lottie JSON, animated SVG, a zip of SVG frames or a sprite sheet for the loop, at 15, 24, 30 or 60 frames a second. **Lottie is the one to use in mobile apps** (lottie-ios, lottie-android, lottie-react-native, Flutter's lottie package). It has one vector layer per frame, so a 4 second loop at 30 fps is about 2 MB; 15 fps halves that. There is no GIF for the smooth style, because its soft edges do not suit GIF's on or off transparency.

To change it: body outlines are in `BODIES` and toppers in `tops()` in `draw.ts`; moods and moves are in `MOODS` and `ACTIONS` in `motion.ts` (each returns any of the `SPose` fields for time `t`). Add a new move to both `ACTIONS` and `CYCLE`, and to the pixel version, since they share the ids.

## Download it

On the demo page, every card has a **Download** button (it shows on hover), and so do the header and the Build a look preview. It opens a panel where you can:

- **Hold a pose:** press **Hold this pose** (or Space), then step with the arrow buttons, the arrow keys or the slider. Every "This frame" download uses the held frame.
- Change the mood, move and facing, and turn the loop blink on or off.
- Pick a size for PNG and GIF: 4x to 64x of the 26 x 22 grid (16x is 416 x 352 px).

| Format | What it is | Use it for |
|---|---|---|
| SVG (this frame) | Vector. One `<path>` per colour, `shape-rendering="crispEdges"`, `viewBox="0 0 26 22"`. Width and height are set by the size you pick, but it stays sharp at any size. | Figma, design files, icons, print. |
| Copy SVG | The same SVG on the clipboard. | Paste straight into Figma as editable vector layers. |
| PNG (this frame) | Transparent PNG at the picked size, no smoothing. | Anywhere that needs a bitmap. |
| Lottie JSON | Vector animation. One shape layer per run of the same frame, at 10 fps. | iOS (lottie-ios), Android (lottie-android), React Native, web (lottie-web), and Figma through a Lottie plugin. |
| GIF | Animated, transparent, loops forever, 10 fps. Size stops at 16x to keep files small. | Figma (GIFs play in prototypes), Slack, docs, email. |
| Animated SVG | One vector file. Each frame is a group shown at its moment with SVG `<animate>`. | Web pages and apps that show SVG (`<img src>` works). Figma imports only the first frame. |
| All frames as SVG (zip) | One SVG per frame, numbered, in a folder. | Figma frame by frame or Smart Animate, After Effects, any tool that builds an animation from frames. |
| Sprite sheet PNG | Every frame in one row, transparent. The file name gives the frame count and size, e.g. `_sheet_60f_416x352.png`. Size drops if the sheet would be too big for a browser. | Games, native apps, CSS `steps()` animation. |

**Loop length.** Each download is one clean loop. The page finds the shortest length after which the mood and move repeat exactly (for example walk 4 s, wave 4 s, typing 6 s), up to 24 seconds. With **Blink once in the loop** on, the loop is made at least 4 seconds long and the eyes close for 2 frames near the end, so it does not look frozen.

**File names** look like `wiora_round-acorn-ink-none_happy_typing_f47.svg`: the look id with dashes, the mood, the move, `_left` if it faces left, and the frame number for stills.

### From code

```ts
import { DEFAULT_LOOK, loopFrames, renderFrame, frameSvg, animatedGif, lottie, framesZip, download } from "./mascot";

const still = renderFrame(DEFAULT_LOOK, "happy", "wave", 12);          // frame 12, no blink
download(frameSvg(still, 16), "wave.svg");

const frames = loopFrames(DEFAULT_LOOK, "love", "dance", { facing: "left", blink: true });
download(animatedGif(frames, 10, 8), "dance.gif");
download(JSON.stringify(lottie(frames, "dance", 10, 8)), "dance.json", "application/json");
download(framesZip(frames, "dance"), "dance.zip");
```

`frameSvg`, `animatedSvg`, `animatedGif`, `lottie` and `framesZip` work in Node too (no DOM). `framePng`, `spriteSheetPng` and `download` need a browser.

## How it is drawn

- **Canvas:** 26 × 22 pixels. The character sits at offset (5, 8), so effects like clouds and Z's have room around it. In the code, a character pixel `(x, y)` lands at canvas `(x + 5, y + 8)`.
- **Character grid:** the body fills x 0 to 15. The head line is row 5. The eyes are on rows 7 and 8, at x 4 and x 10. The mouth is on rows 9 and 10, at x 6 to 9. The feet are on row 12. Toppers use rows 4 and up, and negative rows go higher. Drop's tip starts at row 2.
- **Layers, back to front:** outline, body and topper, feet, eyes, mouth, arms, effects. If two layers set the same pixel, the later one wins.
- **Output:** `render.ts` keeps the top pixel per cell, groups by colour and merges each row into runs. Each colour is one `<path>` of rectangles, with `shape-rendering="crispEdges"`, so a frame is only a few SVG elements. Pixels outside the canvas are cropped; the Peek move uses this to hide below the edge.
- **Timing:** a frame counter `t` goes up 10 times a second. Each mood and move is a function of `t` that returns pose parts.

## How to change it

Run `pnpm test` after any change. It catches parts that fall off the canvas and colour sets with missing colours.

**Add a colour set.** Add an entry to `SKINS` in `looks.ts` with all 12 skin keys and a `label`. Add `flat: true` for no outline. Then add its id to `SKIN_IDS` (Looks tab) or `ALT_SKIN_IDS` (Alternative tab).

**Add a shape.** Add an entry to `SHAPES`:

- `rows` lists one row per line from `y0` (default 5) down to row 11. Each row is a span `[from, to]` or a list of x positions.
- Cover x 3 to 12 on rows 7 to 10 so the face fits.
- `feet: false` hides the feet.
- `y0` below 5 makes the shape rise above the head, like Drop.
- `shine` adds light `k` pixels.

**Add a topper.** Add an entry to `TOPS`:

- `rows` is a 16-wide text grid where `.` is empty and any other character is a colour key, for example `C`, `c`, `y` or `R`.
- `y0` is the row the grid starts on, and can be negative.
- `dome: true` adds one row of body above the head, for ears, antennas and so on.

**Add a pattern.** Add an id to `PATTERNS` and a `case` in `buildBody` that paints pixels. Painting only lands on body pixels.

**Add a mood.** Add the id to `AcornMood` and `ACORN_MOODS`, and a function in `MOODS` in `poses.ts`. The function returns eyes, mouth, gaze and effects. The eye kinds are in `pixels.ts`: open, closed, half, happy, big, heart, angry, sad, focused, tiny and orbit. The mouth kinds are small, smile, grin, o, frown, flat, wavy, talk and dot.

**Add a move.** Add the id to `AcornAction` and `ACORN_ACTIONS`, and a function in `ACTIONS` in `poses.ts`. The function takes the frame `t` and returns any of these:

- `feet`, `arms`, `eyeL`, `eyeR`, `mouth`, `look`
- `bodyDy`: moves the body but not the feet
- `allDy`: moves everything
- `dx`, `flip`
- `extras`

Use `t % length` to loop. New arm poses go in `arms()`, new feet in `feet()`, and new effects in `Extra` and `extra()` in `pixels.ts`.

**Change the default look.** Change `DEFAULT_LOOK` (and `ALT_LOOK` for the Alternative tab) in `looks.ts`.
