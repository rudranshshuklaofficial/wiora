import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CANVAS } from "../mascot/pixels";
import { lookId, type AcornLook } from "../mascot/looks";
import { ACORN_ACTIONS, ACORN_MOODS, type AcornAction, type AcornMood } from "../mascot/poses";
import { loopFrames, runsPath, type Frame } from "../mascot/render";
import { animatedGif, animatedSvg, download, framePng, framesZip, frameSvg, lottie, spriteSheetPng } from "../mascot/export";
import { toD } from "../mascot/smooth/geom";
import { SMOOTH_CANVAS } from "../mascot/smooth/draw";
import {
  smoothAnimatedSvg,
  smoothFramesZip,
  smoothLoop,
  smoothLottie,
  smoothPng,
  smoothSpriteSheet,
  smoothSvg,
  type SmoothFrame,
} from "../mascot/smooth/export";

export type MascotStyle = "pixel" | "smooth";

export interface ExportTarget {
  look: AcornLook;
  mood: AcornMood;
  action: AcornAction;
  title: string;
}

interface Format {
  label: string;
  hint: string;
  run: () => unknown;
  done?: string;
}

interface Exporter {
  fps: number;
  count: number;
  view: (i: number, size: number) => ReactNode;
  sizes: { value: number; label: string }[];
  sizeLabel: string;
  still: (i: number, size: number, base: string) => Format[];
  anim: (size: number, base: string) => Format[];
}

function PixelView({ frame, size }: { frame: Frame; size: number }) {
  return (
    <svg width={size} height={(size * CANVAS.h) / CANVAS.w} viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`} shapeRendering="crispEdges">
      {frame.map(({ color, runs }) => (
        <path key={color} d={runsPath(runs)} fill={color} />
      ))}
    </svg>
  );
}

function SmoothView({ frame, size }: { frame: SmoothFrame; size: number }) {
  return (
    <svg width={size} height={(size * SMOOTH_CANVAS.h) / SMOOTH_CANVAS.w} viewBox={`0 0 ${SMOOTH_CANVAS.w} ${SMOOTH_CANVAS.h}`}>
      {frame.map((s, k) => (
        <path
          key={k}
          d={toD(s.c)}
          fill={s.fill ?? "none"}
          stroke={s.stroke}
          strokeWidth={s.stroke ? s.width : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          paintOrder="stroke"
          opacity={s.opacity}
        />
      ))}
    </svg>
  );
}

function pixelExporter(frames: Frame[]): Exporter {
  const n = frames.length;
  const px = (s: number) => `${CANVAS.w * s} x ${CANVAS.h * s}`;
  return {
    fps: 10,
    count: n,
    view: (i, size) => <PixelView frame={frames[i]!} size={size} />,
    sizeLabel: "Size for PNG and GIF",
    sizes: [4, 8, 16, 32, 64].map((s) => ({ value: s, label: `${s}x (${px(s)} px)` })),
    still: (i, scale, base) => [
      { label: "SVG", hint: "Vector, sharp at any size", run: () => download(frameSvg(frames[i]!, scale), `${base}_f${i}.svg`) },
      { label: "Copy SVG", hint: "Paste straight into Figma", run: () => navigator.clipboard.writeText(frameSvg(frames[i]!, scale)), done: "SVG copied. Paste it into Figma." },
      { label: "PNG", hint: `${px(scale)} px, transparent`, run: async () => download(await framePng(frames[i]!, scale), `${base}_f${i}@${scale}x.png`) },
    ],
    anim: (scale, base) => {
      // GIF and sprite sheets get big fast, so they stop at sizes apps and browsers handle well.
      const gif = Math.min(scale, 16);
      const sheet = Math.max(1, Math.min(scale, Math.floor(32000 / (CANVAS.w * n)), Math.floor(Math.sqrt(16e6 / (CANVAS.w * CANVAS.h * n)))));
      return [
        { label: "Lottie JSON", hint: "For iOS, Android, React Native and the web. Figma with a Lottie plugin.", run: () => download(JSON.stringify(lottie(frames, base, 10, scale)), `${base}.json`, "application/json") },
        { label: "GIF", hint: `Plays in Figma, Slack and docs. ${px(gif)} px.`, run: () => download(animatedGif(frames, 10, gif), `${base}@${gif}x.gif`) },
        { label: "Animated SVG", hint: "One vector file that plays in browsers and web apps", run: () => download(animatedSvg(frames, 10, scale), `${base}_animated.svg`) },
        { label: "All frames as SVG (zip)", hint: "One vector file per frame, for Figma Smart Animate", run: () => download(framesZip(frames, base, scale), `${base}_frames.zip`) },
        {
          label: "Sprite sheet PNG",
          hint: `${n} frames in one row, each ${px(sheet)} px. For games and native apps.`,
          run: async () => download(await spriteSheetPng(frames, sheet), `${base}_sheet_${n}f_${CANVAS.w * sheet}x${CANVAS.h * sheet}.png`),
        },
      ];
    },
  };
}

function smoothExporter(frames: SmoothFrame[], fps: number): Exporter {
  const n = frames.length;
  const dims = (w: number) => `${w} x ${Math.round((w * SMOOTH_CANVAS.h) / SMOOTH_CANVAS.w)}`;
  return {
    fps,
    count: n,
    view: (i, size) => <SmoothView frame={frames[i]!} size={size} />,
    sizeLabel: "Size",
    sizes: [260, 520, 1040, 2080, 4160].map((w) => ({ value: w, label: `${dims(w)} px` })),
    still: (i, w, base) => [
      { label: "SVG", hint: "Vector, sharp at any size", run: () => download(smoothSvg(frames[i]!, w), `${base}_f${i}.svg`) },
      { label: "Copy SVG", hint: "Paste straight into Figma", run: () => navigator.clipboard.writeText(smoothSvg(frames[i]!, w)), done: "SVG copied. Paste it into Figma." },
      { label: "PNG", hint: `${dims(w)} px, transparent`, run: async () => download(await smoothPng(frames[i]!, w), `${base}_f${i}_${w}w.png`) },
    ],
    anim: (w, base) => {
      const sheetW = Math.max(52, Math.min(w, Math.floor(32000 / n)));
      return [
        { label: "Lottie JSON", hint: `Best for mobile apps: iOS, Android, React Native, Flutter. ${fps} fps, vector.`, run: () => download(JSON.stringify(smoothLottie(frames, base, fps, w)), `${base}.json`, "application/json") },
        { label: "Animated SVG", hint: "One vector file that plays in browsers and web apps", run: () => download(smoothAnimatedSvg(frames, fps, w), `${base}_animated.svg`) },
        { label: "All frames as SVG (zip)", hint: "One vector file per frame, for Figma Smart Animate", run: () => download(smoothFramesZip(frames, base, w), `${base}_frames.zip`) },
        {
          label: "Sprite sheet PNG",
          hint: `${n} frames in one row, each ${dims(sheetW)} px. For games and native apps.`,
          run: async () => download(await smoothSpriteSheet(frames, sheetW), `${base}_sheet_${n}f_${sheetW}w.png`),
        },
      ];
    },
  };
}

/** Hold a pose, step through frames and download stills or the whole animation. */
export function ExportPanel({ target, dark, style, onClose }: { target: ExportTarget; dark: boolean; style: MascotStyle; onClose: () => void }) {
  const [mood, setMood] = useState(target.mood);
  const [action, setAction] = useState(target.action);
  const [facing, setFacing] = useState<"right" | "left">("right");
  const [blink, setBlink] = useState(true);
  const [size, setSize] = useState(style === "pixel" ? 16 : 1040);
  const [smoothFps, setSmoothFps] = useState(30);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [note, setNote] = useState("");
  const { look } = target;

  const ex = useMemo(
    () =>
      style === "pixel"
        ? pixelExporter(loopFrames(look, mood, action, { facing, blink }))
        : smoothExporter(smoothLoop(look, mood, action, { facing, blink, fps: smoothFps }), smoothFps),
    [style, look, mood, action, facing, blink, smoothFps],
  );
  const n = ex.count;
  const i = ((t % n) + n) % n;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => x + 1), 1000 / ex.fps);
    return () => clearInterval(id);
  }, [playing, ex.fps]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
      if (e.key === "ArrowLeft") {
        setPlaying(false);
        setT((x) => x - 1);
      }
      if (e.key === "ArrowRight") {
        setPlaying(false);
        setT((x) => x + 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const step = (d: number) => {
    setPlaying(false);
    setT((x) => x + d);
  };

  const base = `wiora_${style === "smooth" ? "smooth_" : ""}${lookId(look).replace(/\./g, "-")}_${mood}_${action}${facing === "left" ? "_left" : ""}`;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (msg: string) => {
    setNote(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), 2500);
  };
  const run = async (f: Format) => {
    setNote(`Making ${f.label}...`);
    clearTimeout(timer.current);
    try {
      await f.run();
      flash(f.done ?? `${f.label} saved`);
    } catch (e) {
      flash(`Could not make ${f.label}: ${(e as Error).message}`);
    }
  };

  const panel = dark ? "border-white/10 bg-[#24231f] text-neutral-100" : "border-black/10 bg-[#fbfaf7] text-neutral-900";
  const field = `rounded-lg border px-2 py-1.5 text-sm ${dark ? "border-white/15 bg-neutral-900" : "border-black/15 bg-white"}`;
  const btn = `rounded-lg border px-3 py-2 text-left text-sm ${dark ? "border-white/15 hover:border-white/40" : "border-black/15 bg-white hover:border-black/40"}`;
  const label = "text-xs font-semibold uppercase tracking-wide opacity-50";
  const checker = dark
    ? "repeating-conic-gradient(#2d2c28 0% 25%, #252420 0% 50%) 0 0 / 20px 20px"
    : "repeating-conic-gradient(#ece9e2 0% 25%, #f7f5f0 0% 50%) 0 0 / 20px 20px";
  // A plain function, not a component, so the buttons are not rebuilt on every frame.
  const buttons = (list: Format[], cols: string) => (
    <div className={`grid grid-cols-1 gap-2 ${cols}`}>
      {list.map((f) => (
        <button key={f.label} className={btn} onClick={() => run(f)}>
          <div className="font-medium">{f.label}</div>
          <div className="text-xs opacity-60">{f.hint}</div>
        </button>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Download mascot"
        className={`max-h-full w-full max-w-4xl overflow-auto rounded-2xl border p-5 shadow-2xl ${panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: "inherit" }}>
              Download: {target.title} <span className="text-sm font-normal opacity-60">({style === "pixel" ? "pixel" : "smooth"})</span>
            </h2>
            <p className="text-xs opacity-60">
              <code>{lookId(look)}</code>. Space plays or holds, arrows step a frame, Esc closes.
            </p>
          </div>
          <button className="rounded-lg px-2 py-1 text-sm opacity-60 hover:opacity-100" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex h-[290px] items-center justify-center rounded-xl" style={{ background: checker }}>
              {ex.view(i, Math.min(312, typeof window === "undefined" ? 312 : window.innerWidth - 96))}
            </div>
            <div className="flex items-center gap-2">
              <button className={`${btn} !py-1.5`} onClick={() => step(-1)} aria-label="Previous frame">
                ◀
              </button>
              <button
                className="flex-1 rounded-lg bg-[#3e5aa2] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#566ead]"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Hold this pose" : "Play"}
              </button>
              <button className={`${btn} !py-1.5`} onClick={() => step(1)} aria-label="Next frame">
                ▶
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={n - 1}
              value={i}
              onChange={(e) => {
                setPlaying(false);
                setT(Number(e.target.value));
              }}
              aria-label="Frame"
            />
            <div className="text-center text-xs opacity-60">
              Frame {i + 1} of {n}. The loop is {(n / ex.fps).toFixed(1)} seconds at {ex.fps} frames a second.
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="flex flex-col gap-1">
                <span className={label}>Mood</span>
                <select className={field} value={mood} onChange={(e) => setMood(e.target.value as AcornMood)}>
                  {ACORN_MOODS.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Move</span>
                <select
                  className={field}
                  value={action}
                  onChange={(e) => {
                    setAction(e.target.value as AcornAction);
                    setT(0);
                  }}
                >
                  {ACORN_ACTIONS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Faces</span>
                <select className={field} value={facing} onChange={(e) => setFacing(e.target.value as "left" | "right")}>
                  <option value="right">Right</option>
                  <option value="left">Left</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>{ex.sizeLabel}</span>
                <select className={field} value={size} onChange={(e) => setSize(Number(e.target.value))}>
                  {ex.sizes.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              {style === "smooth" && (
                <label className="flex flex-col gap-1">
                  <span className={label}>Frames a second</span>
                  <select
                    className={field}
                    value={smoothFps}
                    onChange={(e) => {
                      setSmoothFps(Number(e.target.value));
                      setT(0);
                    }}
                  >
                    {[15, 24, 30, 60].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={blink} onChange={(e) => setBlink(e.target.checked)} />
                Blink once in the loop
              </label>
            </div>

            <div>
              <div className={`mb-2 ${label}`}>This frame ({i + 1})</div>
              {buttons(ex.still(i, size, base), "sm:grid-cols-3")}
            </div>
            <div>
              <div className={`mb-2 ${label}`}>Full animation ({n} frames)</div>
              {buttons(ex.anim(size, base), "sm:grid-cols-2")}
            </div>
            <div className="h-5 text-sm opacity-70" aria-live="polite">{note}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
