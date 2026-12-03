import { arms, CANVAS, eyes, extra, feet, mouth, type Color, type Px, SX, SY } from "./pixels";
import { buildBody, colorOf, lookId, outline, SHAPES, SKINS, type AcornLook, type Skin } from "./looks";
import { pose, type AcornAction, type AcornMood } from "./poses";

/** One drawn frame: for each colour, the pixels it covers, merged into row runs [x, y, width]. */
export type Frame = { color: string; runs: [x: number, y: number, w: number][] }[];

export interface FrameOptions {
  /** Eyes shut on this frame. */
  blinking?: boolean;
  /** Face the other way. The whole canvas is mirrored. */
  facing?: "left" | "right";
  /** -1, 0 or 1. Where the eyes look in idle. */
  cursorLook?: number;
}

const bodies = new Map<string, Px[]>();
/** The body only changes with the look, so build it once per look. */
function body(look: AcornLook): Px[] {
  const id = lookId(look);
  let b = bodies.get(id);
  if (!b) {
    if (bodies.size > 2000) bodies.clear();
    bodies.set(id, (b = buildBody(look)));
  }
  return b;
}

/** Every pixel of one frame, placed on the 26x22 canvas. Later pixels win. */
export function framePixels(look: AcornLook, mood: AcornMood, action: AcornAction, t: number, opts: FrameOptions = {}): Px[] {
  const { blinking = false, facing = "right", cursorLook = 0 } = opts;
  const p = pose(mood, action, t, blinking, facing === "left" ? -cursorLook : cursorLook);
  const skin: Skin = SKINS[look.skin];
  const shift = (list: Px[]) => list.map(([x, y, c]) => [x, y + p.bodyDy, c] as Px);
  const solid: Px[] = [...shift(body(look)), ...(SHAPES[look.shape].feet ? feet(p.feet) : [])];
  const sprite: Px[] = [
    ...(skin.flat ? [] : outline(solid)),
    ...solid,
    ...shift(eyes(p.eyeL, p.eyeR, p.look, t)),
    ...shift(mouth(p.mouth)),
    ...shift(arms(p.arms)),
    ...p.extras.flatMap(extra),
  ];
  // Flip around the sprite's middle, place it on the canvas, then mirror the canvas when facing left.
  return sprite.map(([x, y, c]) => {
    const cx = (p.flip ? 15 - x : x) + SX + p.dx;
    return [facing === "left" ? CANVAS.w - 1 - cx : cx, y + SY + p.allDy, c] as Px;
  });
}

/** Keeps the top pixel per cell, drops what falls outside the canvas, and groups by colour. */
export function toFrame(pixels: Px[], look: AcornLook): Frame {
  const top = new Map<number, Color>();
  for (const [x, y, c] of pixels) {
    if (x < 0 || y < 0 || x >= CANVAS.w || y >= CANVAS.h) continue;
    top.set(y * CANVAS.w + x, c);
  }
  const skin: Skin = SKINS[look.skin];
  const byColor = new Map<string, boolean[]>();
  for (const [i, c] of top) {
    const hex = colorOf(c, skin).toLowerCase();
    (byColor.get(hex) ?? byColor.set(hex, []).get(hex)!)[i] = true;
  }
  return [...byColor].map(([color, cells]) => {
    const runs: [number, number, number][] = [];
    for (let y = 0; y < CANVAS.h; y++) {
      for (let x = 0; x < CANVAS.w; x++) {
        if (!cells[y * CANVAS.w + x]) continue;
        let w = 1;
        while (x + w < CANVAS.w && cells[y * CANVAS.w + x + w]) w++;
        runs.push([x, y, w]);
        x += w - 1;
      }
    }
    return { color, runs };
  });
}

export function renderFrame(look: AcornLook, mood: AcornMood, action: AcornAction, t: number, opts?: FrameOptions): Frame {
  return toFrame(framePixels(look, mood, action, t, opts), look);
}

/** SVG path data for one colour: a rectangle per row run. */
export const runsPath = (runs: Frame[number]["runs"]) => runs.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join("");

/** A short text key, so two frames can be compared. */
export const frameKey = (f: Frame) => f.map((c) => c.color + runsPath(c.runs)).join("|");

const MAX_LOOP = 240;

/** The shortest number of frames after which this mood and move repeat. Capped at 24 seconds. */
export function loopLength(look: AcornLook, mood: AcornMood, action: AcornAction, facing: "left" | "right" = "right"): number {
  const keys = Array.from({ length: MAX_LOOP * 2 }, (_, t) => frameKey(renderFrame(look, mood, action, t, { facing })));
  for (let n = 1; n <= MAX_LOOP; n++) {
    let ok = true;
    for (let t = 0; t < MAX_LOOP && ok; t++) ok = keys[t] === keys[t + n];
    if (ok) return n;
  }
  return MAX_LOOP;
}

export interface LoopOptions {
  facing?: "left" | "right";
  /** Add one blink near the end, and make the loop at least 4 seconds so it does not blink too often. */
  blink?: boolean;
}

/** Every frame of one full loop, at 10 frames a second. */
export function loopFrames(look: AcornLook, mood: AcornMood, action: AcornAction, opts: LoopOptions = {}): Frame[] {
  const { facing = "right", blink = true } = opts;
  const base = loopLength(look, mood, action, facing);
  const n = blink ? base * Math.max(1, Math.ceil(40 / base)) : base;
  return Array.from({ length: n }, (_, t) =>
    renderFrame(look, mood, action, t, { facing, blinking: blink && (t === n - 6 || t === n - 5) }),
  );
}
