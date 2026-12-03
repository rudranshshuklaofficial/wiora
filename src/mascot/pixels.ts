/**
 * The pixel mascot, drawn from scratch on a 16 x 13 grid. The body comes from looks.ts. Every pose is built from layers:
 * body, eyes, mouth, feet, arms and extras (Z's, thought clouds, hearts...). Layers are plain
 * pixel lists, so new poses are just new lists.
 */

/** Colours that belong to the character. Each skin in looks.ts sets all of them. */
export type SkinKey = "C" | "c" | "s" | "B" | "b" | "k" | "h" | "p" | "E" | "W" | "m" | "o";

/** Colours for effects and props. They stay the same in every skin. */
export const FX = {
  K: "#1b1d24", // ink for bubbles, "?" and other effects
  r: "#d9524f", // tongue
  R: "#d6423f", // hearts, "!", bows
  y: "#f2b632", // sparkles, stars, crowns, halos
  d: "#7cc6f2", // sweat, tears
  z: "#2974d4", // Z's
  g: "#b9b2a8", // dust, steam, speed lines
  w: "#ffffff", // bubble fill, spots
  L: "#5d6470", // laptop
  l: "#9aa3ae", // laptop keys
  f: "#2f6b33", // leaf stem
  F: "#5fae5a", // leaf
  n: "#efe6d2", // horns
  q: "#f2a7b5", // inner ears
  a: "#2974d4", // propeller blade
} as const;

export type Color = SkinKey | keyof typeof FX;
export type Px = [x: number, y: number, c: Color];

/** Canvas size in pixels. The sprite sits at (SX, SY) so extras fit around it. */
export const CANVAS = { w: 26, h: 22 } as const;
export const SX = 5;
export const SY = 8;

export const grid = (rows: string[], y0 = 0): Px[] =>
  rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === "." ? [] : [[x, y + y0, ch as Color] as Px])));

// ---------- Eyes ----------

export type EyeKind =
  | "open"
  | "closed"
  | "half"
  | "happy"
  | "big"
  | "heart"
  | "angry"
  | "sad"
  | "focused"
  | "tiny"
  | "orbit";

const LEFT = 4;
const RIGHT = 10;
const EYE_Y = 7;

function oneEye(kind: EyeKind, x0: number, side: "L" | "R", t: number): Px[] {
  const y0 = EYE_Y;
  const P = (x: number, y: number, c: Color = "E"): Px => [x0 + x, y0 + y, c];
  switch (kind) {
    case "open":
      return [P(0, 0), P(1, 0, "W"), P(0, 1), P(1, 1)];
    case "closed":
      return [P(0, 1), P(1, 1)];
    case "half":
      return [P(0, 0, "b"), P(1, 0, "b"), P(0, 1), P(1, 1)];
    case "happy": // a little "^"
      return side === "L" ? [P(0, 1), P(1, 0), P(2, 1)] : [P(-1, 1), P(0, 0), P(1, 1)];
    case "big":
      return [P(0, -1), P(1, -1, "W"), P(0, 0), P(1, 0), P(0, 1), P(1, 1)];
    case "heart": {
      const o = side === "L" ? 0 : -1;
      return [P(o, 0, "R"), P(o + 2, 0, "R"), P(o, 1, "R"), P(o + 1, 1, "R"), P(o + 2, 1, "R"), P(o + 1, 2, "R")];
    }
    case "angry": // brow slants down toward the middle
      return [...oneEye("open", x0, side, t), side === "L" ? P(1, -1) : P(0, -1)];
    case "sad": // brow slants down toward the outside
      return [...oneEye("open", x0, side, t), side === "L" ? P(0, -1) : P(1, -1)];
    case "focused":
      return [P(0, 0), P(1, 0), P(0, 1), P(1, 1)];
    case "tiny":
      return [P(side === "L" ? 1 : 0, 1)];
    case "orbit": {
      // the shine runs round the eye: dizzy
      const spots: [number, number][] = [[1, 0], [1, 1], [0, 1], [0, 0]];
      const [sx, sy] = spots[(t + (side === "L" ? 0 : 2)) % 4]!;
      return [P(0, 0), P(1, 0), P(0, 1), P(1, 1), P(sx, sy, "W")];
    }
  }
}

export function eyes(left: EyeKind, right: EyeKind, look: [number, number], t: number): Px[] {
  const move = (px: Px[]): Px[] => px.map(([x, y, c]) => [x + look[0], y + look[1], c]);
  return [...move(oneEye(left, LEFT, "L", t)), ...move(oneEye(right, RIGHT, "R", t))];
}

// ---------- Mouth ----------

export type MouthKind = "small" | "smile" | "grin" | "o" | "frown" | "flat" | "wavy" | "talk" | "dot";

export function mouth(kind: MouthKind): Px[] {
  switch (kind) {
    case "small":
      return [[7, 9, "m"], [8, 9, "m"]];
    case "smile":
      return [[6, 9, "m"], [7, 10, "m"], [8, 10, "m"], [9, 9, "m"]];
    case "grin":
      return [[6, 9, "E"], [7, 9, "E"], [8, 9, "E"], [9, 9, "E"], [7, 10, "r"], [8, 10, "r"]];
    case "o":
      return [[7, 9, "E"], [8, 9, "E"], [7, 10, "E"], [8, 10, "E"]];
    case "frown":
      return [[7, 9, "m"], [8, 9, "m"], [6, 10, "m"], [9, 10, "m"]];
    case "flat":
      return [[6, 9, "m"], [7, 9, "m"], [8, 9, "m"], [9, 9, "m"]];
    case "wavy":
      return [[6, 10, "m"], [7, 9, "m"], [8, 10, "m"], [9, 9, "m"]];
    case "talk":
      return [[7, 9, "E"], [8, 9, "E"], [7, 10, "r"], [8, 10, "r"]];
    case "dot":
      return [[7, 9, "m"]];
  }
}

// ---------- Feet ----------

export type FeetKind = "stand" | "apart" | "together" | "none" | "strideA" | "strideB" | "liftL" | "liftR";

export function feet(kind: FeetKind): Px[] {
  const pair = (a: number, b: number): Px[] => [[a, 12, "b"], [a + 1, 12, "b"], [b, 12, "b"], [b + 1, 12, "b"]];
  switch (kind) {
    case "stand":
      return pair(5, 9);
    case "apart":
      return pair(4, 10);
    case "together":
      return pair(6, 8);
    case "none":
      return [];
    case "liftL": // left foot up, right foot planted
      return [[5, 11, "b"], [6, 11, "b"], [9, 12, "b"], [10, 12, "b"]];
    case "liftR":
      return [[5, 12, "b"], [6, 12, "b"], [9, 11, "b"], [10, 11, "b"]];
    case "strideA": // back foot kicked up behind, front foot planted ahead
      return [[2, 11, "b"], [3, 11, "b"], [10, 12, "b"], [11, 12, "b"]];
    case "strideB": // back foot planted under, front foot reaching forward
      return [[5, 12, "b"], [6, 12, "b"], [12, 11, "b"], [13, 11, "b"]];
  }
}

// ---------- Arms ----------

export type ArmPose =
  | "none"
  | "waveA"
  | "waveB"
  | "up"
  | "upLeft"
  | "upRight"
  | "out"
  | "chin"
  | "typeA"
  | "typeB"
  | "keysRest"
  | "keysL"
  | "keysR"
  | "keysUp"
  | "hug"
  | "gesture"
  | "pumpA"
  | "pumpB"
  | "swingA"
  | "swingB"
  | "raiseLow"
  | "raiseMid"
  | "waveIn"
  | "waveOut";

const L = (pts: [number, number][]): Px[] => pts.map(([x, y]) => [x, y, "h"] as Px);

export function arms(pose: ArmPose): Px[] {
  const rightUp = L([[14, 8], [15, 7], [15, 6]]);
  const leftUp = L([[1, 8], [0, 7], [0, 6]]);
  const rightOut = L([[14, 9], [15, 9]]);
  const leftOut = L([[1, 9], [0, 9]]);
  switch (pose) {
    case "none":
      return [];
    case "waveA":
      return rightUp;
    case "waveB":
      return L([[14, 8], [14, 7], [14, 6]]);
    case "up":
      return [...leftUp, ...rightUp];
    case "upLeft":
      return [...leftUp, ...rightOut];
    case "upRight":
      return [...leftOut, ...rightUp];
    case "out":
      return [...leftOut, ...rightOut];
    case "chin":
      return L([[14, 10], [13, 11], [12, 11]]);
    // Hands on the laptop deck, either side of the lid. A lifted hand is one row up.
    case "keysRest":
      return L([[1, 12], [0, 12], [14, 12], [15, 12]]);
    case "keysL":
      return L([[1, 11], [0, 11], [14, 12], [15, 12]]);
    case "keysR":
      return L([[1, 12], [0, 12], [14, 11], [15, 11]]);
    case "keysUp": // winding up for Enter
      return L([[1, 9], [0, 10], [14, 9], [15, 10]]);
    case "typeA":
      return L([[2, 11], [3, 11], [12, 12], [13, 12]]);
    case "typeB":
      return L([[2, 12], [3, 12], [12, 11], [13, 11]]);
    case "hug":
      return L([[1, 9], [1, 10], [14, 9], [14, 10]]);
    case "gesture":
      return [...rightOut, ...L([[15, 8]])];
    // A proper wave: the arm comes up in two steps, then a mitten hand swings side to side.
    case "raiseLow":
      return L([[14, 9], [15, 9], [1, 10]]);
    case "raiseMid":
      return L([[14, 9], [15, 8], [16, 7], [16, 6], [1, 10]]);
    case "waveIn": // hand up, clear of the head
      return L([[14, 9], [15, 8], [16, 7], [16, 6], [16, 4], [17, 4], [16, 5], [17, 5], [1, 10]]);
    case "waveOut": // hand tipped out to the side
      return L([[14, 9], [15, 8], [16, 7], [17, 6], [18, 5], [19, 5], [18, 6], [19, 6], [1, 10]]);
    case "swingA": // small hands swinging at the sides
      return L([[14, 9], [1, 10]]);
    case "swingB":
      return L([[14, 10], [1, 9]]);
    case "pumpA": // front arm swings up, back arm swings down
      return L([[14, 9], [15, 8], [1, 10], [0, 11]]);
    case "pumpB":
      return L([[14, 10], [15, 11], [1, 9], [0, 8]]);
  }
}

// ---------- Extras (drawn around the sprite) ----------

export type Extra =
  | { kind: "zzz"; t: number }
  | { kind: "think"; f: number }
  | { kind: "bulb"; f: number }
  | { kind: "bang" }
  | { kind: "question" }
  | { kind: "sweat"; t: number }
  | { kind: "tear"; t: number }
  | { kind: "hearts"; t: number }
  | { kind: "sparkles"; t: number }
  | { kind: "notes"; t: number }
  | { kind: "steam"; t: number }
  | { kind: "speed"; t: number }
  | { kind: "dust" }
  | { kind: "kick"; t: number }
  | { kind: "waveLines"; out: boolean }
  | { kind: "stars"; t: number }
  | { kind: "laptop"; glow: boolean }
  | { kind: "code"; t: number };

/** Adds a dark outline around a shape, so white bubbles show on light pages. */
function outlined(fill: [number, number][], color: Color): Px[] {
  const key = (x: number, y: number) => `${x},${y}`;
  const inside = new Set(fill.map(([x, y]) => key(x, y)));
  const edge = new Map<string, Px>();
  for (const [x, y] of fill) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(x + dx!, y + dy!);
      if (!inside.has(k)) edge.set(k, [x + dx!, y + dy!, "K"]);
    }
  }
  return [...edge.values(), ...fill.map(([x, y]) => [x, y, color] as Px)];
}

/** A dark ring around any set of pixels. */
function outlinePx(px: Px[]): Px[] {
  const inside = new Set(px.map(([x, y]) => `${x},${y}`));
  const ring = new Map<string, Px>();
  for (const [x, y] of px)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      if (!inside.has(`${x + dx},${y + dy}`)) ring.set(`${x + dx},${y + dy}`, [x + dx, y + dy, "K"]);
  return [...ring.values()];
}

const rect = (x0: number, y0: number, w: number, h: number): [number, number][] =>
  Array.from({ length: w * h }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)]);

const heart = (x: number, y: number): Px[] =>
  [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]].map(([a, b]) => [x + a!, y + b!, "R"] as Px);

const plus = (x: number, y: number, c: Color = "y"): Px[] => [[x, y, c], [x - 1, y, c], [x + 1, y, c], [x, y - 1, c], [x, y + 1, c]];

export function extra(e: Extra): Px[] {
  switch (e.kind) {
    case "zzz": {
      const rise = e.t % 8 < 4 ? 0 : -1;
      const big: Px[] = [[16, 0], [17, 0], [18, 0], [19, 0], [18, 1], [17, 2], [16, 3], [17, 3], [18, 3], [19, 3]].map(([x, y]) => [x!, y! + rise, "z"]);
      const small: Px[] = [[19, -2], [20, -2], [19, -1], [20, -1]].map(([x, y]) => [x!, y! + rise, "z"]);
      return e.t % 16 < 12 ? [...big, ...small] : big;
    }
    case "think": {
      // Puffs rise one by one, then a cloud with dots that bounce like someone typing.
      const out: Px[] = [];
      if (e.f >= 1) out.push(...outlined([[14, 3]], "w"));
      if (e.f >= 4) out.push(...outlined(rect(15, 0, 2, 2), "w"));
      if (e.f >= 7) {
        const cloud: [number, number][] = [[14, -7], [15, -7], [17, -7], [18, -7], ...rect(13, -6, 7, 2), ...rect(14, -4, 5, 1)];
        out.push(...outlined(cloud, "w"));
        const shown = e.f < 10 ? 0 : Math.min(3, Math.floor((e.f - 10) / 3) + 1);
        const hop = Math.floor(e.f / 2) % 3;
        for (let k = 0; k < shown; k++) out.push([14 + k * 2, -5 - (k === hop ? 1 : 0), "K"]);
      }
      return out;
    }
    case "bulb": {
      // The idea: a lightbulb over the head with blinking rays.
      const glass: Px[] = [
        ...rect(7, -7, 2, 1), ...rect(6, -6, 4, 2), ...rect(7, -4, 2, 1),
      ].map(([x, y]) => [x, y, "y"] as Px);
      const shine: Px = [7, -6, "w"];
      const base: Px[] = [[7, -3, "l"], [8, -3, "l"], [7, -2, "L"], [8, -2, "L"]];
      const ring = outlinePx([...glass, ...base]);
      const rays: Px[] = e.f % 4 < 2
        ? [[4, -7, "y"], [11, -7, "y"], [3, -5, "y"], [12, -5, "y"], [5, -9, "y"], [10, -9, "y"]]
        : [[4, -5, "y"], [11, -5, "y"], [7, -9, "y"], [8, -9, "y"]];
      return [...ring, ...glass, shine, ...base, ...rays];
    }
    case "bang":
      return [[17, -4, "R"], [17, -3, "R"], [17, -2, "R"], [17, 0, "R"]];
    case "question":
      return ([[16, -5], [17, -6], [18, -6], [19, -5], [19, -4], [18, -3], [18, -2], [18, 0]] as [number, number][]).map(
        ([x, y]) => [x, y, "K"] as Px,
      );
    case "sweat": {
      const y = 5 + (e.t % 6 < 3 ? 0 : 1);
      return [[14, y, "d"], [14, y + 1, "d"], [15, y + 1, "d"]];
    }
    case "tear": {
      const y = 9 + (e.t % 6);
      return y > 12 ? [] : [[4, y, "d"], [11, y, "d"]];
    }
    case "hearts": {
      const a = (e.t % 12) - 0;
      const b = ((e.t + 6) % 12) - 0;
      return [...heart(15, 2 - Math.floor(a / 2)), ...heart(-3, 3 - Math.floor(b / 2))].filter(([, y]) => y > -8);
    }
    case "sparkles": {
      const on = e.t % 4 < 2;
      return on ? [...plus(-2, 1), ...plus(18, 4), [16, -2, "y"]] : [...plus(17, 0), ...plus(-1, 6), [-3, -1, "y"]];
    }
    case "notes": {
      const up = e.t % 6 < 3 ? 0 : -1;
      const note = (x: number, y: number): Px[] => [[x, y, "K"], [x + 1, y, "K"], [x + 1, y - 1, "K"], [x + 1, y - 2, "K"], [x + 2, y - 2, "K"]];
      return [...note(16, 1 + up), ...note(-4, 3 - up)];
    }
    case "steam": {
      const k = e.t % 4;
      return [[2, -1 - (k % 2), "g"], [3, -2 - (k % 2), "g"], [13, -1 - ((k + 1) % 2), "g"], [12, -2 - ((k + 1) % 2), "g"]];
    }
    case "speed": {
      const s = e.t % 2;
      return [[-4 - s, 5, "g"], [-3 - s, 5, "g"], [-5 + s, 8, "g"], [-4 + s, 8, "g"], [-3 + s, 8, "g"], [-4 - s, 11, "g"], [-3 - s, 11, "g"]];
    }
    case "waveLines":
      // Little motion marks on the side the hand just swung to.
      return e.out
        ? [[20, 3, "g"], [20, 4, "g"], [20, 7, "g"], [20, 8, "g"]]
        : [[15, 2, "g"], [14, 2, "g"], [18, 2, "g"], [19, 2, "g"]];
    case "kick": {
      // Little dust puffs left behind each step, drifting back and up.
      const p = e.t % 4;
      return [
        [1 - p, 12 - (p >> 1), "g"],
        [-1 - p, 11 - (p >> 1), "g"],
        ...(p < 2 ? ([[-3 - p, 12, "g"]] as Px[]) : []),
      ];
    }
    case "dust":
      return [[2, 12, "g"], [1, 11, "g"], [13, 12, "g"], [14, 11, "g"]];
    case "stars": {
      const spots: [number, number][] = [[3, -1], [8, -3], [13, -1], [8, 1]];
      return [0, 1].map((i) => {
        const [x, y] = spots[(e.t + i * 2) % 4]!;
        return [x, y, "y"] as Px;
      });
    }
    case "laptop": {
      // Seen from the front: the back of the open lid with a small logo, and the deck below.
      const lid = rect(2, 11, 12, 2).map(([x, y]) => [x, y, "L"] as Px);
      const logo: Px[] = [[7, 11, e.glow ? "w" : "l"], [8, 11, e.glow ? "w" : "l"]];
      const deck = rect(-1, 13, 18, 1).map(([x, y]) => [x, y, "l"] as Px);
      return [...lid, ...logo, ...deck];
    }
    case "code": {
      // Little code symbols drift up beside the laptop while it types.
      const glyphs: [number, number][][] = [
        [[1, 0], [0, 1], [1, 2]], // <
        [[2, 0], [1, 1], [0, 2]], // /
        [[0, 0], [1, 1], [0, 2]], // >
        [[1, 0], [0, 1], [1, 1], [1, 2]], // {
      ];
      const out: Px[] = [];
      for (let i = 0; i < 3; i++) {
        const age = (e.t + i * 4) % 12;
        if (age > 9) continue;
        const n = Math.floor((e.t + i * 4) / 12) + i;
        const left = n % 2 === 0;
        const g = glyphs[n % glyphs.length]!;
        const x0 = left ? -4 : 17;
        const y0 = 8 - Math.floor(age / 2);
        out.push(...g.map(([x, y]) => [x0 + x, y0 + y, "z"] as Px));
      }
      return out;
    }
  }
}
