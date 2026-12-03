import { useEffect, useMemo, useRef, useState } from "react";
import { CANVAS } from "../mascot/pixels";
import { lookId, type AcornLook } from "../mascot/looks";
import { ACORN_ACTIONS, ACORN_MOODS, type AcornAction, type AcornMood } from "../mascot/poses";
import { loopFrames, runsPath, type Frame } from "../mascot/render";
import { animatedGif, animatedSvg, download, framePng, framesZip, frameSvg, lottie, spriteSheetPng } from "../mascot/export";

export interface ExportTarget {
  look: AcornLook;
  mood: AcornMood;
  action: AcornAction;
  title: string;
}

const FPS = 10;
const SCALES = [4, 8, 16, 32, 64];

function FrameView({ frame, size }: { frame: Frame; size: number }) {
  return (
    <svg width={size} height={(size * CANVAS.h) / CANVAS.w} viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`} shapeRendering="crispEdges">
      {frame.map(({ color, runs }) => (
        <path key={color} d={runsPath(runs)} fill={color} />
      ))}
    </svg>
  );
}

/** Hold a pose, step through frames and download stills or the whole animation. */
export function ExportPanel({ target, dark, onClose }: { target: ExportTarget; dark: boolean; onClose: () => void }) {
  const [mood, setMood] = useState(target.mood);
  const [action, setAction] = useState(target.action);
  const [facing, setFacing] = useState<"right" | "left">("right");
  const [blink, setBlink] = useState(true);
  const [scale, setScale] = useState(16);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [note, setNote] = useState("");
  const { look } = target;

  const frames = useMemo(() => loopFrames(look, mood, action, { facing, blink }), [look, mood, action, facing, blink]);
  const n = frames.length;
  const i = ((t % n) + n) % n;
  const frame = frames[i]!;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => x + 1), 1000 / FPS);
    return () => clearInterval(id);
  }, [playing]);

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
  // GIF and sprite sheets get big fast, so they stop at sizes apps and browsers handle well.
  const gifScale = Math.min(scale, 16);
  // Browsers cap a canvas near 32,000 px wide and about 16 million pixels in all.
  const sheetScale = Math.max(1, Math.min(scale, Math.floor(32000 / (CANVAS.w * n)), Math.floor(Math.sqrt(16e6 / (CANVAS.w * CANVAS.h * n)))));

  const base = `wiora_${lookId(look).replace(/\./g, "-")}_${mood}_${action}${facing === "left" ? "_left" : ""}`;
  const px = (s: number) => `${CANVAS.w * s} x ${CANVAS.h * s}`;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (msg: string) => {
    setNote(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), 2500);
  };
  const run = async (label: string, job: () => unknown, done = `${label} saved`) => {
    try {
      await job();
      flash(done);
    } catch (e) {
      flash(`Could not make ${label}: ${(e as Error).message}`);
    }
  };

  const panel = dark ? "border-white/10 bg-[#24231f] text-neutral-100" : "border-black/10 bg-[#fbfaf7] text-neutral-900";
  const field = `rounded-lg border px-2 py-1.5 text-sm ${dark ? "border-white/15 bg-neutral-900" : "border-black/15 bg-white"}`;
  const btn = `rounded-lg border px-3 py-2 text-left text-sm ${dark ? "border-white/15 hover:border-white/40" : "border-black/15 bg-white hover:border-black/40"}`;
  const checker = dark
    ? "repeating-conic-gradient(#2d2c28 0% 25%, #252420 0% 50%) 0 0 / 20px 20px"
    : "repeating-conic-gradient(#ece9e2 0% 25%, #f7f5f0 0% 50%) 0 0 / 20px 20px";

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
            <h2 className="text-lg font-bold" style={{ color: "inherit" }}>Download: {target.title}</h2>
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
              <FrameView frame={frame} size={Math.min(312, typeof window === "undefined" ? 312 : window.innerWidth - 96)} />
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
              Frame {i + 1} of {n}. The loop is {(n / FPS).toFixed(1)} seconds at {FPS} frames a second.
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide opacity-50">Mood</span>
                <select className={field} value={mood} onChange={(e) => setMood(e.target.value as AcornMood)}>
                  {ACORN_MOODS.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide opacity-50">Move</span>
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
                <span className="text-xs font-semibold uppercase tracking-wide opacity-50">Faces</span>
                <select className={field} value={facing} onChange={(e) => setFacing(e.target.value as "left" | "right")}>
                  <option value="right">Right</option>
                  <option value="left">Left</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide opacity-50">Size for PNG and GIF</span>
                <select className={field} value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                  {SCALES.map((s) => (
                    <option key={s} value={s}>
                      {s}x ({px(s)} px)
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={blink} onChange={(e) => setBlink(e.target.checked)} />
                Blink once in the loop (makes short loops at least 4 seconds)
              </label>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-50">This frame ({i + 1})</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button className={btn} onClick={() => run("SVG", () => download(frameSvg(frame, scale), `${base}_f${i}.svg`))}>
                  <div className="font-medium">SVG</div>
                  <div className="text-xs opacity-60">Vector, sharp at any size</div>
                </button>
                <button
                  className={btn}
                  onClick={() => run("SVG", () => navigator.clipboard.writeText(frameSvg(frame, scale)), "SVG copied. Paste it into Figma.")}
                >
                  <div className="font-medium">Copy SVG</div>
                  <div className="text-xs opacity-60">Paste straight into Figma</div>
                </button>
                <button className={btn} onClick={() => run("PNG", async () => download(await framePng(frame, scale), `${base}_f${i}@${scale}x.png`))}>
                  <div className="font-medium">PNG</div>
                  <div className="text-xs opacity-60">{px(scale)} px, transparent</div>
                </button>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-50">Full animation ({n} frames)</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  className={btn}
                  onClick={() => run("Lottie", () => download(JSON.stringify(lottie(frames, base, FPS, scale)), `${base}.json`, "application/json"))}
                >
                  <div className="font-medium">Lottie JSON</div>
                  <div className="text-xs opacity-60">For iOS, Android, React Native and the web. Figma with a Lottie plugin.</div>
                </button>
                <button className={btn} onClick={() => run("GIF", () => download(animatedGif(frames, FPS, gifScale), `${base}@${gifScale}x.gif`))}>
                  <div className="font-medium">GIF</div>
                  <div className="text-xs opacity-60">Plays in Figma, Slack and docs. {px(gifScale)} px.</div>
                </button>
                <button className={btn} onClick={() => run("Animated SVG", () => download(animatedSvg(frames, FPS, scale), `${base}_animated.svg`))}>
                  <div className="font-medium">Animated SVG</div>
                  <div className="text-xs opacity-60">One vector file that plays in browsers and web apps</div>
                </button>
                <button className={btn} onClick={() => run("Frames", () => download(framesZip(frames, base, scale), `${base}_frames.zip`))}>
                  <div className="font-medium">All frames as SVG (zip)</div>
                  <div className="text-xs opacity-60">One vector file per frame, for Figma Smart Animate</div>
                </button>
                <button
                  className={btn}
                  onClick={() => run("Sprite sheet", async () => download(await spriteSheetPng(frames, sheetScale), `${base}_sheet_${n}f_${CANVAS.w * sheetScale}x${CANVAS.h * sheetScale}.png`))}
                >
                  <div className="font-medium">Sprite sheet PNG</div>
                  <div className="text-xs opacity-60">{n} frames in one row, each {px(sheetScale)} px. For games and native apps.</div>
                </button>
              </div>
            </div>
            <div className="h-5 text-sm opacity-70" aria-live="polite">{note}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
