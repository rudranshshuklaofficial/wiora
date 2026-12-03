/**
 * Motion for the smooth mascot. Same moods and moves as the pixel one, but every value is a
 * smooth function of time in seconds, built as short story beats (wind up, act, settle).
 * Easing and timings here are our own; they follow the agentiquette guide's ideas:
 * one clear story per move, few moving parts, and eyes, face and topper that track together.
 */
import type { AcornAction, AcornMood } from "../poses";
import { clamp, lerp } from "./geom";

export type SEye = "open" | "closed" | "half" | "happy" | "big" | "heart" | "angry" | "sad" | "focused" | "tiny" | "orbit";
export type SMouth = "small" | "smile" | "grin" | "o" | "frown" | "flat" | "wavy" | "talk" | "dot";

export type SExtra =
  | { kind: "zzz" | "hearts" | "sparkles" | "notes" | "steam" | "sweat" | "tear" | "stars" | "speed" | "kick" | "code"; p: number }
  | { kind: "think"; p: number }
  | { kind: "bulb"; p: number }
  | { kind: "dust"; p: number }
  | { kind: "bang" | "question" }
  | { kind: "waveLines"; p: number }
  | { kind: "laptop"; glow: number };

export interface SPose {
  eyeL: SEye;
  eyeR: SEye;
  /** 0 shut, 1 open. Multiplies the eye height. */
  eyeOpen: number;
  /** Where the eyes look, each -1 to 1. */
  look: [number, number];
  mouth: SMouth;
  /** For talking, 0 to 1. */
  mouthOpen: number;
  /** Arm angles in degrees: 0 hangs down, 90 points out, 180 points up, below 0 reaches in front. */
  armL: number;
  armR: number;
  /** Feet offsets [dx, dy] from their spots, and how far apart they stand. */
  footL: [number, number];
  footR: [number, number];
  feetGap: number;
  feet: boolean;
  /** Body (with face and topper) up or down, in canvas units. Feet stay put. */
  bodyY: number;
  /** 1 is normal. Above 1 is taller and thinner, below 1 is squashed. */
  squash: number;
  /** Lean in degrees, around the feet. */
  tilt: number;
  /** Moves everything. */
  allY: number;
  dx: number;
  /** -1 to 1 width, for turning round smoothly. */
  turn: number;
  extras: SExtra[];
}

// ---------- Easing ----------

export const ease = {
  inOut: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  in: (x: number) => x * x * x,
  /** Overshoots a little, then settles. */
  back: (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2),
  sine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
};

/** 0 to 1 over [a, b], eased. */
const seg = (t: number, a: number, b: number, f: (x: number) => number = ease.inOut) => f(clamp((t - a) / (b - a)));
/** A spring that has been kicked at time 0: wobbles and dies down. */
const wobble = (t: number, freq: number, decay: number) => (t < 0 ? 0 : Math.exp(-decay * t) * Math.sin(2 * Math.PI * freq * t));
const wave = (t: number, period: number, phase = 0) => Math.sin(2 * Math.PI * (t / period + phase));

// ---------- Loop lengths ----------

/** How long one cycle of each move is, in seconds. */
const CYCLE: Record<AcornAction, number> = {
  idle: 3.2,
  blink: 1.2,
  walk: 0.8,
  run: 0.48,
  jump: 1.6,
  wave: 4,
  celebrate: 1.2,
  dance: 1.6,
  ponder: 4.6,
  talk: 2.4,
  typing: 6,
  nod: 0.8,
  shake: 0.8,
  lookAround: 3.5,
  float: 2.4,
  spin: 2.4,
  shiver: 1,
  peek: 4,
  sleep: 4,
};

/** The loop used for exports and for the live clock: whole cycles, at least 4 seconds. */
export function loopSeconds(action: AcornAction): number {
  const c = CYCLE[action];
  return c * Math.max(1, Math.ceil(4 / c - 1e-9));
}

/** Phase 0..1 of an effect that repeats every `period` seconds, snapped so it fits the loop exactly. */
const ph = (t: number, period: number, loop: number) => {
  const p = loop / Math.max(1, Math.round(loop / period));
  return (((t % p) + p) % p) / p;
};

// ---------- Moods ----------

type Part = Partial<SPose>;
type Fn = (t: number, loop: number) => Part;

const MOODS: Record<AcornMood, Fn> = {
  happy: () => ({ mouth: "smile" }),
  joy: () => ({ eyeL: "happy", eyeR: "happy", mouth: "grin" }),
  excited: (t, L) => ({ eyeL: "big", eyeR: "big", mouth: "grin", extras: [{ kind: "sparkles", p: ph(t, 1.6, L) }] }),
  surprised: () => ({ eyeL: "big", eyeR: "big", mouth: "o", extras: [{ kind: "bang" }] }),
  thinking: () => ({ mouth: "flat", look: [0.8, -0.7] }),
  working: (t, L) => ({ eyeL: "focused", eyeR: "focused", mouth: "flat", look: [0, 0.6], extras: [{ kind: "sweat", p: ph(t, 2, L) }] }),
  sleepy: (t, L) => {
    const p = ph(t, 3, L);
    // Eyes drift shut, flutter half open, drift shut again.
    const open = p < 0.7 ? 0.12 : 0.12 + 0.45 * Math.sin(((p - 0.7) / 0.3) * Math.PI);
    return { eyeL: "half", eyeR: "half", eyeOpen: open, mouth: "dot", extras: [{ kind: "zzz", p: ph(t, 2.4, L) }] };
  },
  sad: (t, L) => ({ eyeL: "sad", eyeR: "sad", mouth: "frown", look: [0, 0.6], extras: [{ kind: "tear", p: ph(t, 2, L) }] }),
  angry: (t, L) => ({ eyeL: "angry", eyeR: "angry", mouth: "frown", extras: [{ kind: "steam", p: ph(t, 1.6, L) }] }),
  confused: () => ({ eyeL: "big", eyeR: "tiny", mouth: "wavy", tilt: -4, extras: [{ kind: "question" }] }),
  love: (t, L) => ({ eyeL: "heart", eyeR: "heart", mouth: "smile", extras: [{ kind: "hearts", p: ph(t, 2, L) }] }),
  dizzy: (t, L) => ({ eyeL: "orbit", eyeR: "orbit", mouth: "wavy", tilt: 3 * Math.sin(2 * Math.PI * ph(t, 1.6, L)), extras: [{ kind: "stars", p: ph(t, 2, L) }] }),
  wink: () => ({ eyeL: "open", eyeR: "happy", mouth: "smile" }),
  scared: (t, L) => ({ eyeL: "big", eyeR: "big", mouth: "wavy", extras: [{ kind: "sweat", p: ph(t, 1.2, L) }] }),
};

// ---------- Moves ----------

const ACTIONS: Record<AcornAction, Fn> = {
  idle: (t) => {
    // Slow breath: a little taller on the in-breath.
    const b = wave(t, 3.2);
    return { squash: 1 + 0.012 * b, bodyY: -0.6 * b };
  },
  blink: (t) => {
    // A double blink each cycle.
    const f = t % 1.2;
    const lid = (a: number) => 1 - Math.max(0, 1 - Math.abs(f - a) / 0.07);
    return { eyeOpen: Math.min(lid(0.75), lid(0.95)) };
  },
  walk: (t) => {
    // One step per foot per 0.8 s. The body dips when a foot lands and rises as it passes.
    const a = (t / 0.8) * 2 * Math.PI;
    const s = Math.sin(a);
    return {
      footL: [6 * Math.cos(a), -7 * Math.max(0, s)],
      footR: [-6 * Math.cos(a), -7 * Math.max(0, -s)],
      bodyY: 2.5 * Math.abs(Math.cos(a)) - 1,
      squash: 1 - 0.02 * Math.abs(Math.cos(a)),
      tilt: 2.5 * s,
      armL: 14 - 22 * Math.cos(a),
      armR: 14 + 22 * Math.cos(a),
      look: [0.7, 0],
    };
  },
  run: (t) => {
    const a = (t / 0.48) * 2 * Math.PI;
    const s = Math.sin(a);
    const air = Math.abs(s);
    return {
      footL: [12 * Math.cos(a), -13 * Math.max(0, s)],
      footR: [-12 * Math.cos(a), -13 * Math.max(0, -s)],
      allY: -6 * air,
      bodyY: 3 * (1 - air),
      squash: 0.96 + 0.06 * air,
      tilt: 8,
      armL: 40 - 50 * Math.cos(a),
      armR: 40 + 50 * Math.cos(a),
      look: [1, 0],
      extras: [{ kind: "speed", p: (t / 0.48) % 1 }, { kind: "kick", p: (t / 0.48) % 1 }],
    };
  },
  jump: (t) => {
    // Wind up, launch, hang at the top, land, settle.
    const f = t % 1.6;
    const crouch = seg(f, 0, 0.2, ease.out) - seg(f, 0.2, 0.3);
    const up = seg(f, 0.25, 0.6, ease.out) - seg(f, 0.6, 0.92, ease.in);
    const land = f > 0.92 ? wobble(f - 0.92, 2.6, 6) : 0;
    const air = f > 0.25 && f < 0.92;
    return {
      allY: -52 * up,
      squash: 1 - 0.14 * crouch + (air ? 0.1 * (1 - up) * seg(f, 0.25, 0.4) : 0) - 0.14 * land,
      bodyY: 5 * crouch,
      feetGap: air ? -8 : 0,
      armL: air ? lerp(20, 155, seg(f, 0.25, 0.45, ease.back)) * (1 - seg(f, 0.8, 0.95)) : 10,
      armR: air ? lerp(20, 155, seg(f, 0.25, 0.45, ease.back)) * (1 - seg(f, 0.8, 0.95)) : 10,
      eyeL: air ? "big" : undefined,
      eyeR: air ? "big" : undefined,
      extras: f > 0.9 && f < 1.4 ? [{ kind: "dust", p: (f - 0.9) / 0.5 }] : [],
    };
  },
  wave: (t) => {
    // Raise the arm, wave four times with a little body sway, lower it, rest.
    const f = t % 4;
    const raise = seg(f, 0, 0.45, ease.back) * (1 - seg(f, 2.9, 3.4));
    const swing = f > 0.45 && f < 2.9 ? Math.sin(((f - 0.45) / 2.45) * 4 * 2 * Math.PI) * Math.min(1, (f - 0.45) * 4, (2.9 - f) * 4) : 0;
    return {
      armR: 6 + 140 * raise + 22 * swing,
      armL: 6,
      tilt: -3 * raise + 1.5 * swing,
      mouth: f > 0.3 && f < 2 ? "grin" : "smile",
      look: [0, 0],
      squash: 1 + 0.03 * raise * (1 - raise) * 4,
      extras: Math.abs(swing) > 0.85 ? [{ kind: "waveLines", p: swing > 0 ? 1 : 0 }] : [],
    };
  },
  celebrate: (t, L) => {
    const f = t % 0.6;
    const hop = Math.sin((f / 0.6) * Math.PI);
    return {
      allY: -18 * hop,
      squash: 1 + 0.06 * hop - (f < 0.08 ? 0.08 : 0),
      armL: 150 + 12 * wave(t, 0.6),
      armR: 150 - 12 * wave(t, 0.6),
      eyeL: "happy",
      eyeR: "happy",
      mouth: "grin",
      extras: [{ kind: "sparkles", p: ph(t, 1.2, L) }],
    };
  },
  dance: (t, L) => {
    const s = wave(t, 1.6);
    const beat = Math.abs(Math.sin((t / 0.4) * Math.PI));
    return {
      dx: 9 * s,
      tilt: -6 * s,
      bodyY: 2.5 * beat,
      squash: 1 - 0.025 * beat,
      armL: 80 + 60 * Math.max(0, s),
      armR: 80 + 60 * Math.max(0, -s),
      footL: [0, -4 * Math.max(0, s) * beat],
      footR: [0, -4 * Math.max(0, -s) * beat],
      extras: [{ kind: "notes", p: ph(t, 1.6, L) }],
    };
  },
  ponder: (t) => {
    const f = t % 4.6;
    if (f < 3.4) {
      // Hand to chin, eyes drift up, the thought cloud fills.
      const drift = wave(f, 2.8);
      return {
        armR: lerp(6, -60, seg(f, 0, 0.5)),
        mouth: "dot",
        look: [0.6 + 0.3 * drift, -0.8],
        tilt: 3 * seg(f, 0, 0.6),
        extras: [{ kind: "think", p: f / 3.4 }],
      };
    }
    // Aha: bulb pops, eyes wide, a small hop, finger up.
    const g = f - 3.4;
    return {
      armR: lerp(-60, 165, seg(g, 0, 0.25, ease.back)) - 8 * wobble(g - 0.25, 3, 5),
      eyeL: "big",
      eyeR: "big",
      mouth: g < 0.25 ? "o" : "grin",
      allY: -14 * Math.sin(clamp(g / 0.4) * Math.PI),
      squash: 1 + 0.06 * Math.sin(clamp(g / 0.4) * Math.PI) - 0.06 * wobble(g - 0.4, 3, 7),
      extras: [{ kind: "bulb", p: g / 1.2 }],
    };
  },
  talk: (t) => {
    // Syllables: uneven open and close, with pauses between words.
    const word = [1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1];
    const i = Math.floor(t / 0.2) % word.length;
    const s = Math.sin(((t % 0.2) / 0.2) * Math.PI);
    return {
      mouth: "talk",
      mouthOpen: word[i]! * s * (0.5 + 0.5 * ((i * 7) % 3) / 2),
      armR: 10 + 50 * seg(t % 2.4, 0.2, 0.7) * (1 - seg(t % 2.4, 1.6, 2.2)),
      bodyY: -1 * s * word[i]!,
      tilt: 2 * wave(t, 2.4),
    };
  },
  typing: (t) => {
    // 6 seconds: type, stop to think, type, lift hands, hit Enter, pleased.
    const f = t % 6;
    const base: Part = { feet: false, extras: [{ kind: "laptop", glow: 1 }] };
    const taps = [0, 1, 0, 2, 1, 0, 1, 1, 2];
    const k = taps[Math.floor(f / 0.12) % taps.length]!;
    const press = Math.sin(((f % 0.12) / 0.12) * Math.PI);
    const typingArms = { armL: -38 + (k === 0 ? 10 * press : 0), armR: -38 + (k === 1 ? 10 * press : 0) };
    if (f < 1.8 || (f >= 2.8 && f < 4.2)) {
      return { ...base, ...typingArms, eyeL: "half", eyeR: "half", look: [0, 0.3], mouth: "flat", extras: [{ kind: "laptop", glow: 1 }, { kind: "code", p: (f % 1.4) / 1.4 }] };
    }
    if (f < 2.8) return { ...base, armL: -38, armR: -38, look: [0.7, -0.8], mouth: "dot", tilt: 2 };
    if (f < 4.6) return { ...base, armL: lerp(-38, -10, seg(f, 4.2, 4.5, ease.out)), armR: lerp(-38, -10, seg(f, 4.2, 4.5, ease.out)), mouth: "flat", allY: -4 * seg(f, 4.2, 4.5) };
    const g = f - 4.6;
    return {
      ...base,
      armL: lerp(-10, -42, seg(g, 0, 0.08, ease.in)),
      armR: lerp(-10, -42, seg(g, 0, 0.08, ease.in)),
      squash: 1 - 0.06 * wobble(g - 0.08, 2.5, 6),
      eyeL: g < 0.3 ? "big" : "happy",
      eyeR: g < 0.3 ? "big" : "happy",
      mouth: g < 0.3 ? "o" : "smile",
      extras: [{ kind: "laptop", glow: 0.6 + 0.4 * wave(g, 0.8) }, ...(g > 0.3 && g < 1.1 ? [{ kind: "sparkles" as const, p: (g - 0.3) / 0.8 }] : [])],
    };
  },
  nod: (t) => {
    const n = Math.max(0, Math.sin((t / 0.8) * 2 * Math.PI));
    return { look: [0, 0.7 * n], bodyY: 2.5 * n, tilt: 0, squash: 1 - 0.02 * n };
  },
  shake: (t) => {
    const s = wave(t, 0.8);
    return { look: [s, 0], dx: 3 * s, tilt: 3 * s };
  },
  lookAround: (t) => {
    const spots: [number, number][] = [[-1, 0], [1, 0], [1, -0.8], [-1, -0.8], [0, 0]];
    const d = 0.7;
    const i = Math.floor(t / d) % spots.length;
    const from = spots[(i + spots.length - 1) % spots.length]!;
    const to = spots[i]!;
    const w = seg(t % d, 0, 0.22, ease.out);
    return { look: [lerp(from[0], to[0], w), lerp(from[1], to[1], w)], tilt: -3 * lerp(from[0], to[0], w) };
  },
  float: (t) => {
    const s = wave(t, 2.4);
    return { allY: -18 - 7 * s, feetGap: -8, tilt: 2 * wave(t, 2.4, 0.25), squash: 1 + 0.015 * s };
  },
  spin: (t) => {
    // Turn round every 1.2 s: the width eases through zero.
    const f = t % 2.4;
    const half = f < 1.2 ? 0 : 1;
    const g = f % 1.2;
    const w = seg(g, 0, 0.45);
    const sign = half ? -1 : 1;
    return { turn: sign * Math.cos(w * Math.PI), allY: -8 * Math.sin(w * Math.PI), feetGap: -6 * Math.sin(w * Math.PI) };
  },
  shiver: (t, L) => ({
    dx: 1.6 * Math.sin(2 * Math.PI * 12 * t),
    armL: -20,
    armR: -20,
    mouth: "wavy",
    squash: 0.98,
    extras: [{ kind: "sweat", p: ph(t, 1, L) }],
  }),
  peek: (t) => {
    const f = t % 4;
    const up = seg(f, 0, 0.6, ease.back) * (1 - seg(f, 3, 3.6, ease.in));
    const lookX = f < 1.4 ? -1 : f < 2.2 ? 1 : 0;
    return { allY: 110 * (1 - up), look: [lookX, -0.2], eyeL: "big", eyeR: "big" };
  },
  sleep: (t, L) => {
    const b = wave(t, 4);
    return { eyeL: "closed", eyeR: "closed", mouth: "dot", squash: 1 + 0.025 * b, bodyY: -1.5 * b, extras: [{ kind: "zzz", p: ph(t, 2, L) }] };
  },
};

const EMPTY: SPose = {
  eyeL: "open",
  eyeR: "open",
  eyeOpen: 1,
  look: [0, 0],
  mouth: "small",
  mouthOpen: 0,
  armL: 8,
  armR: 8,
  footL: [0, 0],
  footR: [0, 0],
  feetGap: 0,
  feet: true,
  bodyY: 0,
  squash: 1,
  tilt: 0,
  allY: 0,
  dx: 0,
  turn: 1,
  extras: [],
};

const NO_BLINK: SEye[] = ["closed", "happy", "tiny"];

export interface SPoseOptions {
  /** Where the eyes look in idle, from the pointer. */
  cursor?: [number, number];
  /** Extra lid close from a blink, 0 to 1. */
  blink?: number;
}

/** The full pose at time t (seconds). The move wins over the mood where both set a value. */
export function smoothPose(mood: AcornMood, action: AcornAction, t: number, opts: SPoseOptions = {}): SPose {
  const L = loopSeconds(action);
  const tt = ((t % L) + L) % L;
  const m = MOODS[mood](tt, L);
  const a = ACTIONS[action](tt, L);
  const clean = (o: Part) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Part;
  const p: SPose = { ...EMPTY, ...clean(m), ...clean(a), extras: [...(m.extras ?? []), ...(a.extras ?? [])] };
  if (a.tilt !== undefined && m.tilt !== undefined) p.tilt = a.tilt + m.tilt;
  if (action === "idle" && !m.look && opts.cursor) p.look = opts.cursor;
  const blink = opts.blink ?? 0;
  if (blink > 0) {
    if (!NO_BLINK.includes(p.eyeL) || !NO_BLINK.includes(p.eyeR)) p.eyeOpen = Math.min(p.eyeOpen, 1 - blink);
  }
  return p;
}

/** Blend two poses, for a soft change from one move or mood to the next. */
export function blendPose(a: SPose, b: SPose, w: number): SPose {
  const n = (x: number, y: number) => lerp(x, y, w);
  const v = (x: [number, number], y: [number, number]): [number, number] => [n(x[0], y[0]), n(x[1], y[1])];
  const pick = w < 0.5 ? a : b;
  return {
    ...pick,
    eyeOpen: n(a.eyeOpen, b.eyeOpen),
    look: v(a.look, b.look),
    mouthOpen: n(a.mouthOpen, b.mouthOpen),
    armL: n(a.armL, b.armL),
    armR: n(a.armR, b.armR),
    footL: v(a.footL, b.footL),
    footR: v(a.footR, b.footR),
    feetGap: n(a.feetGap, b.feetGap),
    bodyY: n(a.bodyY, b.bodyY),
    squash: n(a.squash, b.squash),
    tilt: n(a.tilt, b.tilt),
    allY: n(a.allY, b.allY),
    dx: n(a.dx, b.dx),
    turn: n(a.turn, b.turn),
  };
}
