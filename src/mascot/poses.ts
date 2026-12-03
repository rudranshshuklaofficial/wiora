import type { ArmPose, EyeKind, Extra, FeetKind, MouthKind } from "./pixels";

export type AcornMood =
  | "happy"
  | "joy"
  | "excited"
  | "surprised"
  | "thinking"
  | "working"
  | "sleepy"
  | "sad"
  | "angry"
  | "confused"
  | "love"
  | "dizzy"
  | "wink"
  | "scared";

export type AcornAction =
  | "idle"
  | "blink"
  | "walk"
  | "run"
  | "jump"
  | "wave"
  | "celebrate"
  | "dance"
  | "ponder"
  | "talk"
  | "typing"
  | "nod"
  | "shake"
  | "lookAround"
  | "float"
  | "spin"
  | "shiver"
  | "peek"
  | "sleep";

export const ACORN_MOODS: { id: AcornMood; label: string }[] = [
  { id: "happy", label: "Happy" },
  { id: "joy", label: "Joy" },
  { id: "excited", label: "Excited" },
  { id: "surprised", label: "Surprised" },
  { id: "thinking", label: "Thinking" },
  { id: "working", label: "Working" },
  { id: "sleepy", label: "Sleepy" },
  { id: "sad", label: "Sad" },
  { id: "angry", label: "Angry" },
  { id: "confused", label: "Confused" },
  { id: "love", label: "In love" },
  { id: "dizzy", label: "Dizzy" },
  { id: "wink", label: "Wink" },
  { id: "scared", label: "Scared" },
];

export const ACORN_ACTIONS: { id: AcornAction; label: string; hint: string }[] = [
  { id: "idle", label: "Idle", hint: "Breathes, blinks, eyes follow your cursor" },
  { id: "blink", label: "Blinking", hint: "Quick double blinks" },
  { id: "walk", label: "Walking", hint: "Steps, bobs and swings its arms" },
  { id: "run", label: "Running", hint: "Big strides, arms pumping, dust behind" },
  { id: "jump", label: "Jumping", hint: "Crouch, up, land with dust" },
  { id: "wave", label: "Waving", hint: "Raises a hand and waves hello" },
  { id: "celebrate", label: "Celebrating", hint: "Arms up, hops, sparkles" },
  { id: "dance", label: "Dancing", hint: "Side to side with music" },
  { id: "ponder", label: "Thinking", hint: "Hmm... then a lightbulb moment" },
  { id: "talk", label: "Talking", hint: "Mouth moves, hand gestures" },
  { id: "typing", label: "Typing", hint: "Types, thinks, types, hits Enter" },
  { id: "nod", label: "Nodding", hint: "Yes" },
  { id: "shake", label: "Head shake", hint: "No" },
  { id: "lookAround", label: "Looking around", hint: "Left, right, up" },
  { id: "float", label: "Floating", hint: "Hovers up and down" },
  { id: "spin", label: "Turning", hint: "Turns to face the other way" },
  { id: "shiver", label: "Shivering", hint: "Cold or scared" },
  { id: "peek", label: "Peeking", hint: "Pops up, looks, hides" },
  { id: "sleep", label: "Sleeping", hint: "Eyes shut, Z's float up" },
];

export interface Pose {
  eyeL: EyeKind;
  eyeR: EyeKind;
  look: [number, number];
  mouth: MouthKind;
  feet: FeetKind;
  arms: ArmPose;
  /** Moves body and face, feet stay on the ground. In pixels, + is down. */
  bodyDy: number;
  /** Moves everything. */
  allDy: number;
  dx: number;
  flip: boolean;
  extras: Extra[];
}

const MOODS: Record<AcornMood, (t: number) => Partial<Pose>> = {
  happy: () => ({ eyeL: "open", eyeR: "open", mouth: "smile" }),
  joy: () => ({ eyeL: "happy", eyeR: "happy", mouth: "grin" }),
  excited: (t) => ({ eyeL: "big", eyeR: "big", mouth: "grin", extras: [{ kind: "sparkles", t }] }),
  surprised: () => ({ eyeL: "big", eyeR: "big", mouth: "o", extras: [{ kind: "bang" }] }),
  thinking: () => ({ eyeL: "open", eyeR: "open", mouth: "flat", look: [1, -1] }),
  working: (t) => ({ eyeL: "focused", eyeR: "focused", mouth: "flat", look: [0, 1], extras: [{ kind: "sweat", t }] }),
  sleepy: (t) => ({ eyeL: t % 30 < 22 ? "closed" : "half", eyeR: t % 30 < 22 ? "closed" : "half", mouth: "dot", extras: [{ kind: "zzz", t }] }),
  sad: (t) => ({ eyeL: "sad", eyeR: "sad", mouth: "frown", look: [0, 1], extras: [{ kind: "tear", t }] }),
  angry: (t) => ({ eyeL: "angry", eyeR: "angry", mouth: "frown", extras: [{ kind: "steam", t }] }),
  confused: () => ({ eyeL: "big", eyeR: "tiny", mouth: "wavy", extras: [{ kind: "question" }] }),
  love: (t) => ({ eyeL: "heart", eyeR: "heart", mouth: "smile", extras: [{ kind: "hearts", t }] }),
  dizzy: (t) => ({ eyeL: "orbit", eyeR: "orbit", mouth: "wavy", extras: [{ kind: "stars", t }] }),
  wink: () => ({ eyeL: "open", eyeR: "happy", mouth: "smile" }),
  scared: (t) => ({ eyeL: "big", eyeR: "big", mouth: "wavy", dx: t % 2 ? 0 : 0, extras: [{ kind: "sweat", t }] }),
};

const cycle = <T>(t: number, every: number, list: T[]): T => list[Math.floor(t / every) % list.length]!;

/** What the body does on frame t (10 frames a second). Fields left out keep the mood's value. */
const ACTIONS: Record<AcornAction, (t: number) => Partial<Pose>> = {
  idle: (t) => ({ bodyDy: t % 24 >= 20 ? 1 : 0 }),
  blink: () => ({}),
  walk: (t) => {
    // Step, pass, step, pass. Two frames each, so one full cycle is 0.8 seconds.
    const phase = Math.floor(t / 2) % 4;
    const step = phase % 2 === 0;
    return {
      feet: step ? "apart" : phase === 1 ? "liftL" : "liftR",
      arms: phase < 2 ? "swingA" : "swingB",
      bodyDy: step ? 1 : 0,
      look: t % 40 < 32 ? [1, 0] : [0, 0],
    };
  },
  run: (t) => {
    // Four beats: step, in the air, other step, in the air.
    const beat = t % 4;
    const air = beat % 2 === 1;
    return {
      feet: air ? "together" : beat === 0 ? "strideA" : "strideB",
      arms: beat < 2 ? "pumpA" : "pumpB",
      allDy: air ? -1 : 0,
      bodyDy: air ? 0 : 1,
      look: [1, 0],
      extras: [{ kind: "speed", t }, { kind: "kick", t }],
    };
  },
  jump: (t) => {
    const f = t % 14;
    const air = [0, 0, -2, -4, -5, -6, -5, -4, -2, 0, 0, 0, 0, 0][f]!;
    return {
      allDy: air,
      bodyDy: f === 1 || f === 9 ? 1 : 0,
      feet: air < 0 ? "together" : "stand",
      arms: air < -1 ? "up" : "none",
      extras: f === 9 || f === 10 ? [{ kind: "dust" }] : [],
    };
  },
  wave: (t) => {
    // 4 seconds: raise the arm, wave four times, lower it, short rest.
    const f = t % 40;
    if (f < 2) return { arms: "raiseLow", mouth: "smile", look: [0, 0] };
    if (f < 4) return { arms: "raiseMid", mouth: "grin", look: [0, 0], allDy: -1 };
    if (f < 28) {
      const out = Math.floor((f - 4) / 3) % 2 === 0;
      return {
        arms: out ? "waveOut" : "waveIn",
        mouth: f < 16 ? "grin" : "smile",
        look: [0, 0],
        bodyDy: out ? 0 : 1,
        extras: (f - 4) % 3 === 0 ? [{ kind: "waveLines", out }] : [],
      };
    }
    if (f < 30) return { arms: "raiseMid", mouth: "smile", look: [0, 0] };
    if (f < 32) return { arms: "raiseLow", mouth: "smile", look: [0, 0] };
    return { mouth: "smile", look: [0, 0] };
  },
  celebrate: (t) => ({
    arms: "up",
    allDy: cycle(t, 2, [0, -2, -3, -2]),
    eyeL: "happy",
    eyeR: "happy",
    mouth: "grin",
    extras: [{ kind: "sparkles", t }],
  }),
  dance: (t) => ({
    dx: cycle(t, 2, [0, 1, 1, 0, 0, -1, -1, 0]),
    bodyDy: cycle(t, 2, [0, 1]),
    arms: cycle(t, 8, ["upLeft", "upRight"] as ArmPose[]),
    feet: cycle(t, 4, ["apart", "together"] as FeetKind[]),
    extras: [{ kind: "notes", t }],
  }),
  ponder: (t) => {
    const f = t % 46;
    if (f < 34) {
      // Hand on chin, eyes drift up while the thought cloud fills.
      return { arms: "chin", mouth: "dot", look: f % 14 < 9 ? [1, -1] : [0, -1], extras: [{ kind: "think", f }] };
    }
    // Aha: bulb on, eyes wide, a little hop and a finger up.
    const g = f - 34;
    return {
      arms: "waveB",
      eyeL: "big",
      eyeR: "big",
      mouth: g < 3 ? "o" : "grin",
      look: [0, 0],
      allDy: g === 1 || g === 2 ? -2 : g === 3 ? -1 : 0,
      feet: g === 1 || g === 2 ? "together" : "stand",
      extras: [{ kind: "bulb", f: g }],
    };
  },
  talk: (t) => ({ mouth: t % 4 < 2 ? "talk" : "small", arms: cycle(t, 6, ["none", "gesture"] as ArmPose[]) }),
  typing: (t) => {
    // 6 seconds: a burst of typing, a pause to think, another burst, then Enter.
    const f = t % 60;
    const base = { feet: "none" as FeetKind, bodyDy: 0 };
    // Uneven taps, like real typing: left, right, or a short gap. Counted from f so the 6 seconds loop cleanly.
    const taps: ArmPose[] = ["keysL", "keysR", "keysL", "keysRest", "keysR", "keysL", "keysR", "keysR", "keysRest"];
    const tap = taps[(f * 5 + (f >> 2)) % taps.length]!;
    if (f < 18 || (f >= 28 && f < 42)) {
      return { ...base, arms: tap, eyeL: "half", eyeR: "half", look: [0, 0], mouth: "flat", extras: [{ kind: "laptop", glow: true }, { kind: "code", t: f }] };
    }
    if (f < 28) {
      // Stops, glances up to think.
      return { ...base, arms: "keysRest", look: f < 24 ? [1, -1] : [0, -1], mouth: "dot", extras: [{ kind: "laptop", glow: true }] };
    }
    if (f < 46) return { ...base, arms: "keysUp", look: [0, 0], mouth: "flat", allDy: -1, extras: [{ kind: "laptop", glow: true }] };
    if (f < 48) {
      // Enter!
      return { ...base, arms: "keysRest", bodyDy: 1, eyeL: "big", eyeR: "big", look: [0, 0], mouth: "o", extras: [{ kind: "laptop", glow: true }] };
    }
    return {
      ...base,
      arms: "keysRest",
      eyeL: "happy",
      eyeR: "happy",
      mouth: "smile",
      look: [0, 0],
      extras: [{ kind: "laptop", glow: f % 4 < 2 }, ...(f < 54 ? [{ kind: "sparkles" as const, t }] : [])],
    };
  },
  nod: (t) => ({ bodyDy: cycle(t, 3, [0, 1]), look: [0, t % 6 < 3 ? 0 : 1] }),
  shake: (t) => {
    const side = cycle(t, 2, [-1, 0, 1, 0]);
    return { look: [side, 0], dx: side };
  },
  lookAround: (t) => ({ look: cycle(t, 7, [[-1, 0], [1, 0], [1, -1], [-1, -1], [0, 0]] as [number, number][]) }),
  float: (t) => ({ allDy: cycle(t, 3, [-1, -2, -3, -3, -2, -1]), feet: "together" }),
  spin: (t) => ({ flip: cycle(t, 6, [false, true]), feet: t % 6 === 0 ? "together" : "stand", allDy: t % 6 === 0 ? -1 : 0 }),
  shiver: (t) => ({ dx: t % 2 ? 1 : 0, arms: "hug", mouth: "wavy", extras: [{ kind: "sweat", t }] }),
  peek: (t) => {
    const f = t % 40;
    const dy = f < 6 ? 14 - f * 2.4 : f < 30 ? 0 : f < 36 ? (f - 30) * 2.4 : 14;
    return { allDy: Math.round(dy), look: f < 14 ? [-1, 0] : f < 22 ? [1, 0] : [0, 0] };
  },
  sleep: (t) => ({ eyeL: "closed", eyeR: "closed", mouth: "dot", bodyDy: t % 20 < 10 ? 0 : 1, extras: [{ kind: "zzz", t }] }),
};

/** Eyes that can blink. */
const BLINKABLE: EyeKind[] = ["open", "big", "angry", "sad", "focused", "heart"];

export function pose(mood: AcornMood, action: AcornAction, t: number, blinking: boolean, cursorLook: number): Pose {
  const m = MOODS[mood](t);
  const a = ACTIONS[action](t);
  const p: Pose = {
    eyeL: "open",
    eyeR: "open",
    look: [0, 0],
    mouth: "small",
    feet: "stand",
    arms: "none",
    bodyDy: 0,
    allDy: 0,
    dx: 0,
    flip: false,
    ...m,
    ...a,
    extras: [...(m.extras ?? []), ...(a.extras ?? [])],
  };
  // In idle, the eyes follow the cursor unless the mood sets a gaze.
  if (action === "idle" && !m.look) p.look = [cursorLook, 0];
  const doubleBlink = action === "blink" && t % 12 >= 8 && t % 12 !== 9;
  if (blinking || doubleBlink) {
    if (BLINKABLE.includes(p.eyeL)) p.eyeL = "closed";
    if (BLINKABLE.includes(p.eyeR)) p.eyeR = "closed";
  }
  return p;
}
