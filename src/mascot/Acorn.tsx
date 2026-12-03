import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { CANVAS } from "./pixels";
import { DEFAULT_LOOK, type AcornLook } from "./looks";
import { type AcornAction, type AcornMood } from "./poses";
import { renderFrame, runsPath } from "./render";

export interface AcornProps {
  mood?: AcornMood;
  /** Shape, topper, colours and pattern. Defaults to the ink acorn. */
  look?: AcornLook;
  action?: AcornAction;
  /** Width in CSS pixels. Multiples of 26 keep every pixel the same size. */
  size?: number;
  /** Eyes follow the cursor, click makes it jump. */
  interactive?: boolean;
  /** Face the other way (for walking left). */
  facing?: "left" | "right";
  className?: string;
  /** Hold this frame (10 frames a second from the start of the move). Stops the clock and random blinks. */
  frame?: number;
}

const FPS = 10;

/** The pixel acorn. Pure SVG, crisp at any size, 10 frames a second. */
export function Acorn({ look = DEFAULT_LOOK, mood = "happy", action = "idle", size = 104, interactive = true, facing = "right", className, frame: held }: AcornProps) {
  const reduced = !!useReducedMotion();
  const [t, setT] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [cursorLook, setCursorLook] = useState(0);
  const [bounce, setBounce] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);

  const holding = held !== undefined;
  // The frame clock. Reduced motion holds still but keeps blinking.
  useEffect(() => {
    if (reduced || holding) return;
    const id = setInterval(() => setT((n) => n + 1), 1000 / FPS);
    return () => clearInterval(id);
  }, [reduced, holding]);

  // Random blink every 2.5 to 5 seconds.
  useEffect(() => {
    if (holding) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        setBlinking(true);
        timer = setTimeout(() => {
          setBlinking(false);
          next();
        }, 160);
      }, 2500 + Math.random() * 2500);
    };
    next();
    return () => clearTimeout(timer);
  }, [holding]);

  // Eyes follow the cursor left and right.
  useEffect(() => {
    if (!interactive || reduced || holding) return;
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      setCursorLook(dx < -40 ? -1 : dx > 40 ? 1 : 0);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [interactive, reduced, holding]);

  // A click plays one jump on top of whatever it is doing.
  const playing = !holding && bounce !== null && t - bounce < 14 ? "jump" : null;
  const frame = holding ? held : playing ? t - bounce! : t;
  const drawn = renderFrame(look, mood, playing ?? action, frame, {
    blinking: !holding && blinking,
    facing,
    cursorLook: holding ? 0 : cursorLook,
  });

  return (
    <svg
      ref={ref}
      className={className}
      width={size}
      height={(size * CANVAS.h) / CANVAS.w}
      viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Acorn mascot, ${mood}, ${action}`}
      onClick={() => interactive && !reduced && !holding && setBounce(t)}
      style={{ cursor: interactive && !holding ? "pointer" : undefined }}
    >
      {drawn.map(({ color, runs }) => (
        <path key={color} d={runsPath(runs)} fill={color} />
      ))}
    </svg>
  );
}
