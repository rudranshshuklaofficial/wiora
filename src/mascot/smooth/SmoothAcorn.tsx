import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { DEFAULT_LOOK, type AcornLook } from "../looks";
import type { AcornAction, AcornMood } from "../poses";
import { clamp, toD } from "./geom";
import { drawSmooth, SMOOTH_CANVAS } from "./draw";
import { blendPose, ease, smoothPose, type SPose } from "./motion";

export interface SmoothAcornProps {
  mood?: AcornMood;
  look?: AcornLook;
  action?: AcornAction;
  /** Width in CSS pixels. Any size works; it is vector. */
  size?: number;
  /** Eyes follow the pointer or finger, a tap makes it jump. */
  interactive?: boolean;
  facing?: "left" | "right";
  className?: string;
  /** Hold this moment, in seconds from the start of the move. Stops the clock, blinks and tracking. */
  time?: number;
  /** Frames a second, 60 by default. Lower it for big grids of small mascots. */
  fps?: number;
}

// One clock for every mascot on the page.
const subs = new Set<(now: number) => void>();
let raf = 0;
const tick = (now: number) => {
  subs.forEach((f) => f(now));
  raf = subs.size ? requestAnimationFrame(tick) : 0;
};
const subscribe = (f: (now: number) => void) => {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(tick);
  return () => void subs.delete(f);
};

/** How far the lids are shut during a blink that started `ms` ago: fast close, short hold, slower open. */
function blinkAt(ms: number): number {
  if (ms < 0 || ms > 240) return 0;
  if (ms < 70) return ease.in(ms / 70);
  if (ms < 110) return 1;
  return 1 - ease.out((ms - 110) / 130);
}

const BLEND_MS = 280;
const JUMP_S = 1.6;

/** The smooth (vector) mascot. Same looks, moods and moves as the pixel one. */
export function SmoothAcorn({
  look = DEFAULT_LOOK,
  mood = "happy",
  action = "idle",
  size = 104,
  interactive = true,
  facing = "right",
  className,
  time,
  fps = 60,
}: SmoothAcornProps) {
  const reduced = !!useReducedMotion();
  const holding = time !== undefined;
  const ref = useRef<SVGSVGElement>(null);
  const [now, setNow] = useState(() => performance.now());
  const [visible, setVisible] = useState(true);

  const s = useRef({
    start: performance.now(),
    key: "",
    from: null as SPose | null,
    fromAt: 0,
    last: null as SPose | null,
    jumpAt: -1e9,
    blinks: [] as number[],
    nextBlink: performance.now() + 1500 + Math.random() * 2500,
    target: [0, 0] as [number, number],
    eyes: [0, 0] as [number, number],
    lastFrame: 0,
  }).current;

  // Only animate while on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (holding || !visible) return;
    return subscribe((t) => {
      // Ease the eyes toward the pointer: quick but never snapping.
      const dt = Math.min(0.05, (t - s.lastFrame) / 1000 || 0);
      const k = 1 - Math.exp(-dt * 10);
      s.eyes = [s.eyes[0] + (s.target[0] - s.eyes[0]) * k, s.eyes[1] + (s.target[1] - s.eyes[1]) * k];
      if (t >= s.nextBlink) {
        s.blinks = [t, ...(Math.random() < 0.2 ? [t + 260] : [])];
        s.nextBlink = t + 2500 + Math.random() * 3000;
      }
      if (t - s.lastFrame >= 1000 / fps - 2) {
        s.lastFrame = t;
        setNow(t);
      }
    });
  }, [holding, visible, fps, s]);

  // Eyes follow the pointer, with a small dead zone so tiny moves do nothing.
  useEffect(() => {
    if (!interactive || reduced || holding) return;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const reach = Math.max(160, r.width * 1.6);
      const axis = (d: number) => {
        const v = clamp(d / reach, -1, 1);
        const dead = 0.08;
        return Math.abs(v) < dead ? 0 : Math.sign(v) * ((Math.abs(v) - dead) / (1 - dead));
      };
      const dx = axis(e.clientX - (r.left + r.width / 2));
      const dy = axis(e.clientY - (r.top + r.height * 0.6));
      s.target = [facing === "left" ? -dx : dx, dy * 0.8];
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [interactive, reduced, holding, facing, s]);

  // A new move or mood starts from its first beat, blending out of the old pose.
  const key = `${mood}|${action}`;
  if (key !== s.key) {
    if (s.key && s.last) {
      s.from = s.last;
      s.fromAt = now;
    }
    s.key = key;
    s.start = now;
  }

  let pose: SPose;
  const jumping = !holding && now - s.jumpAt < JUMP_S * 1000;
  if (holding) {
    pose = smoothPose(mood, action, time);
  } else if (reduced) {
    pose = smoothPose(mood, action, 0, { blink: s.blinks.reduce((m, b) => Math.max(m, blinkAt(now - b)), 0) });
  } else {
    const blink = s.blinks.reduce((m, b) => Math.max(m, blinkAt(now - b)), 0);
    const cursor = interactive ? s.eyes : undefined;
    pose = jumping
      ? smoothPose(mood, "jump", (now - s.jumpAt) / 1000, { blink })
      : smoothPose(mood, action, (now - s.start) / 1000, { blink, cursor });
    if (s.from && now - s.fromAt < BLEND_MS) pose = blendPose(s.from, pose, ease.out((now - s.fromAt) / BLEND_MS));
  }
  s.last = pose;
  const t = holding ? time : (now - s.start) / 1000;
  const shapes = drawSmooth(look, pose, { t, facing });

  return (
    <svg
      ref={ref}
      className={className}
      width={size}
      height={(size * SMOOTH_CANVAS.h) / SMOOTH_CANVAS.w}
      viewBox={`0 0 ${SMOOTH_CANVAS.w} ${SMOOTH_CANVAS.h}`}
      role="img"
      aria-label={`Acorn mascot, ${mood}, ${action}`}
      onClick={() => {
        if (!interactive || reduced || holding || jumping) return;
        s.from = s.last;
        s.fromAt = now;
        s.jumpAt = now;
      }}
      style={{ cursor: interactive && !holding ? "pointer" : undefined, overflow: "hidden" }}
    >
      {shapes.map((sh, i) => (
        <path
          key={i}
          d={toD(sh.c)}
          fill={sh.fill ?? "none"}
          stroke={sh.stroke}
          strokeWidth={sh.stroke ? sh.width : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          paintOrder="stroke"
          opacity={sh.opacity}
        />
      ))}
    </svg>
  );
}
