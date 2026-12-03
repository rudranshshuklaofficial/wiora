import type { AcornLook } from "../looks";
import type { AcornAction, AcornMood } from "../poses";
import { zip } from "../export";
import type { Shape } from "./geom";
import { drawSmooth, shapeSvg, SMOOTH_CANVAS } from "./draw";
import { loopSeconds, smoothPose } from "./motion";

const W = SMOOTH_CANVAS.w;
const H = SMOOTH_CANVAS.h;

/** One moment of the smooth mascot: shapes, back to front. */
export type SmoothFrame = Shape[];

export interface SmoothLoopOptions {
  facing?: "left" | "right";
  /** Add one natural blink near the end of the loop. */
  blink?: boolean;
  fps?: number;
}

/** The lid curve of one blink, `s` seconds after it starts. */
const blinkAt = (s: number) => (s < 0 || s > 0.24 ? 0 : s < 0.07 ? (s / 0.07) ** 3 : s < 0.11 ? 1 : 1 - (1 - (1 - (s - 0.11) / 0.13) ** 3));

/** One moment, `t` seconds into the move. */
export function smoothFrame(look: AcornLook, mood: AcornMood, action: AcornAction, t: number, opts: { facing?: "left" | "right"; blink?: number } = {}): SmoothFrame {
  return drawSmooth(look, smoothPose(mood, action, t, { blink: opts.blink }), { t, facing: opts.facing });
}

/** Every frame of one clean loop. */
export function smoothLoop(look: AcornLook, mood: AcornMood, action: AcornAction, opts: SmoothLoopOptions = {}): SmoothFrame[] {
  const { facing = "right", blink = true, fps = 30 } = opts;
  const L = loopSeconds(action);
  const n = Math.round(L * fps);
  const blinkStart = L - 0.6;
  return Array.from({ length: n }, (_, i) => {
    const t = i / fps;
    return smoothFrame(look, mood, action, t, { facing, blink: blink ? blinkAt(t - blinkStart) : 0 });
  });
}

export function smoothSvg(frame: SmoothFrame, width = 520): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${(width * H) / W}" viewBox="0 0 ${W} ${H}">${frame.map(shapeSvg).join("")}</svg>\n`;
}

/** The loop as one animated SVG: each frame shows at its moment. Plays in browsers and apps that show SVG. */
export function smoothAnimatedSvg(frames: SmoothFrame[], fps = 30, width = 520): string {
  const n = frames.length;
  const keyTimes = frames.map((_, i) => (i / n).toFixed(5)).join(";");
  const dur = `${(n / fps).toFixed(3)}s`;
  const groups = frames
    .map((f, i) => {
      const values = frames.map((_, j) => (j === i ? "visible" : "hidden")).join(";");
      return `<g visibility="${i === 0 ? "visible" : "hidden"}"><animate attributeName="visibility" values="${values}" keyTimes="${keyTimes}" dur="${dur}" calcMode="discrete" repeatCount="indefinite"/>${f.map(shapeSvg).join("")}</g>`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${(width * H) / W}" viewBox="0 0 ${W} ${H}">\n${groups}\n</svg>\n`;
}

export function smoothFramesZip(frames: SmoothFrame[], base: string, width = 520): Blob {
  const pad = String(frames.length - 1).length;
  return zip(frames.map((f, i) => ({ name: `${base}/${base}_${String(i).padStart(pad, "0")}.svg`, text: smoothSvg(f, width) })));
}

// ---------- Raster ----------

function rasterize(svg: string, w: number, h: number): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image(w, h);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => fail(new Error("Could not draw the SVG"));
    img.src = url;
  });
}

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Could not make the PNG"))), "image/png"));

/** A transparent PNG `width` pixels wide. */
export async function smoothPng(frame: SmoothFrame, width = 1040): Promise<Blob> {
  const h = Math.round((width * H) / W);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(await rasterize(smoothSvg(frame, width), width, h), 0, 0, width, h);
  return toPng(canvas);
}

/** Every frame in one row, transparent. Each frame is `width` pixels wide. */
export async function smoothSpriteSheet(frames: SmoothFrame[], width = 260): Promise<Blob> {
  const h = Math.round((width * H) / W);
  const canvas = document.createElement("canvas");
  canvas.width = width * frames.length;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i < frames.length; i++) ctx.drawImage(await rasterize(smoothSvg(frames[i]!, width), width, h), i * width, 0, width, h);
  return toPng(canvas);
}

// ---------- Lottie ----------

const still = <T,>(k: T) => ({ a: 0, k });
const rgba = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255, 1];
};
const round = (n: number) => Math.round(n * 10) / 10;
const pts = (list: [number, number][]) => list.map(([x, y]) => [round(x), round(y)]);

/**
 * The loop as Lottie JSON, for iOS, Android, React Native, Flutter and the web, and Figma
 * through a Lottie plugin. Vector, one layer per frame. Lottie draws the first layer and the
 * first item on top, so the order is reversed from ours.
 */
export function smoothLottie(frames: SmoothFrame[], name: string, fps = 30, width = 520) {
  const s = (width / W) * 100;
  const layers = frames
    .map((frame, i) => ({
      ddd: 0,
      ind: i + 1,
      ty: 4,
      nm: `Frame ${i}`,
      sr: 1,
      ks: { o: still(100), r: still(0), p: still([0, 0, 0]), a: still([0, 0, 0]), s: still([s, s, 100]) },
      ao: 0,
      shapes: [...frame].reverse().map((sh, k) => ({
        ty: "gr",
        nm: `Shape ${frame.length - 1 - k}`,
        it: [
          ...sh.c.map((c) => ({ ty: "sh", ks: still({ c: c.closed, v: pts(c.v), i: pts(c.i), o: pts(c.o) }) })),
          // Fill listed before the stroke, so the fill sits on top, like paint-order stroke in the SVG.
          ...(sh.fill ? [{ ty: "fl", c: still(rgba(sh.fill)), o: still(100), r: 1 }] : []),
          ...(sh.stroke ? [{ ty: "st", c: still(rgba(sh.stroke)), o: still(100), w: still(sh.width ?? 4), lc: 2, lj: 2 }] : []),
          { ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(Math.round((sh.opacity ?? 1) * 100)), sk: still(0), sa: still(0) },
        ],
      })),
      ip: i,
      op: i + 1,
      st: 0,
      bm: 0,
    }))
    .reverse();
  return { v: "5.7.4", fr: fps, ip: 0, op: frames.length, w: width, h: Math.round((width * H) / W), nm: name, ddd: 0, assets: [], layers };
}
