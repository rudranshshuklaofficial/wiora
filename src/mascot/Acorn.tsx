import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { arms, CANVAS, eyes, extra, feet, mouth, type Color, type Px, SX, SY } from "./pixels";
import { buildBody, colorOf, DEFAULT_LOOK, outline, SHAPES, SKINS, type AcornLook, type Skin } from "./looks";
import { pose, type AcornAction, type AcornMood } from "./poses";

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
}

const FPS = 10;

/** One SVG path per colour, so a frame is a handful of elements, not hundreds of rects. */
function toPaths(pixels: Px[]) {
  // Later layers win, so each pixel ends up with exactly one colour.
  const top = new Map<string, Px>();
  for (const px of pixels) {
    const [x, y] = px;
    if (x < 0 || y < 0 || x >= CANVAS.w || y >= CANVAS.h) continue; // outside the frame is cropped
    top.set(`${x},${y}`, px);
  }
  const byColor = new Map<Color, string[]>();
  for (const [x, y, c] of top.values()) {
    (byColor.get(c) ?? byColor.set(c, []).get(c)!).push(`M${x} ${y}h1v1h-1z`);
  }
  return [...byColor].map(([c, d]) => ({ c, d: d.join("") }));
}

/** The pixel acorn. Pure SVG, crisp at any size, 10 frames a second. */
export function Acorn({ look = DEFAULT_LOOK, mood = "happy", action = "idle", size = 104, interactive = true, facing = "right", className }: AcornProps) {
  const reduced = !!useReducedMotion();
  const [t, setT] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [cursorLook, setCursorLook] = useState(0);
  const [bounce, setBounce] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);

  // The frame clock. Reduced motion holds still but keeps blinking.
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setT((n) => n + 1), 1000 / FPS);
    return () => clearInterval(id);
  }, [reduced]);

  // Random blink every 2.5 to 5 seconds.
  useEffect(() => {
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
  }, []);

  // Eyes follow the cursor left and right.
  useEffect(() => {
    if (!interactive || reduced) return;
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      setCursorLook(dx < -40 ? -1 : dx > 40 ? 1 : 0);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [interactive, reduced]);

  // A click plays one jump on top of whatever it is doing.
  const playing = bounce !== null && t - bounce < 14 ? "jump" : null;
  const frame = playing ? t - bounce! : t;
  const p = pose(mood, playing ?? action, frame, blinking, facing === "left" ? -cursorLook : cursorLook);

  const body = useMemo(() => buildBody(look), [look.shape, look.top, look.skin, look.pattern]); // eslint-disable-line react-hooks/exhaustive-deps
  const skin: Skin = SKINS[look.skin];
  const hasFeet = SHAPES[look.shape].feet;

  // Cheap to build (a few hundred pixels), and the frame changes every tick anyway.
  const paths = (() => {
    const solid: Px[] = [...body.map(([x, y, c]) => [x, y + p.bodyDy, c] as Px), ...(hasFeet ? feet(p.feet) : [])];
    const sprite: Px[] = [
      ...(skin.flat ? [] : outline(solid)),
      ...solid,
      ...eyes(p.eyeL, p.eyeR, p.look, frame).map(([x, y, c]) => [x, y + p.bodyDy, c] as Px),
      ...mouth(p.mouth).map(([x, y, c]) => [x, y + p.bodyDy, c] as Px),
      ...arms(p.arms).map(([x, y, c]) => [x, y + p.bodyDy, c] as Px),
      ...p.extras.flatMap(extra),
    ];
    // Flip around the sprite's middle, then place it on the canvas.
    const placed = sprite.map(([x, y, c]) => [(p.flip ? 15 - x : x) + SX + p.dx, y + SY + p.allDy, c] as Px);
    return toPaths(placed);
  })();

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
      onClick={() => interactive && !reduced && setBounce(t)}
      style={{ cursor: interactive ? "pointer" : undefined, transform: facing === "left" ? "scaleX(-1)" : undefined }}
    >
      {paths.map(({ c, d }) => (
        <path key={c} d={d} fill={colorOf(c, skin)} />
      ))}
    </svg>
  );
}
