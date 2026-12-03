/**
 * Looks: the mascot's shape, topper, colours and face pattern. They combine freely, so a
 * handful of parts makes thousands of characters. A look is plain data and has a short id
 * (for example "round.acorn.ink.none"), so it can be saved per user or per bot.
 */
import { FX, grid, type Color, type Px, type SkinKey } from "./pixels";

// ---------- Skins ----------

export type Skin = { label: string; /** Draw no outline, like the first pixel acorn. */ flat?: boolean } & Record<SkinKey, string>;

/** Shared bits most skins keep. */
const base = { E: "#1b1d24", W: "#ffffff", p: "#f2b3bd" };
const warm = { E: "#2a170c", W: "#fff7ec", o: "#2a170c", flat: true };

export const SKINS = {
  // Our app: paper white, ink black and the navy accent.
  ink: { label: "Ink", ...base, C: "#22252b", c: "#3e5aa2", s: "#22252b", B: "#f4f0e8", b: "#d9d1c1", k: "#ffffff", h: "#22252b", m: "#22252b", o: "#22252b" },
  navy: { label: "Navy", ...base, C: "#3e5aa2", c: "#6b81b9", s: "#2a3d70", B: "#e5edff", b: "#c2cff0", k: "#ffffff", h: "#2a3d70", m: "#2a3d70", o: "#1e2b52" },
  moss: { label: "Moss", ...base, C: "#275b2a", c: "#3f7a42", s: "#1b401d", B: "#d4e6c9", b: "#aecb9f", k: "#f0f7ea", h: "#1b401d", m: "#1b401d", o: "#163418" },
  berry: { label: "Berry", ...base, C: "#5b2729", c: "#87312e", s: "#3d191b", B: "#f5dde0", b: "#dfb6bb", k: "#fff2f4", h: "#3d191b", m: "#3d191b", o: "#2e1314", p: "#e98d9c" },
  ember: { label: "Ember", ...base, C: "#b00b05", c: "#d1372f", s: "#6e0703", B: "#ffe6dc", b: "#f2c0ab", k: "#fff5f0", h: "#6e0703", m: "#6e0703", o: "#4a0502", p: "#ff9f94" },
  sky: { label: "Sky", ...base, C: "#2974d4", c: "#8fc0ff", s: "#1a4f94", B: "#ddecff", b: "#b5d3fb", k: "#ffffff", h: "#1a4f94", m: "#1a4f94", o: "#133a6d" },
  slate: { label: "Slate", ...base, C: "#4a5160", c: "#737b8c", s: "#2e333d", B: "#dde1e7", b: "#b9bfca", k: "#f3f5f8", h: "#2e333d", m: "#2e333d", o: "#1f232a" },
  lilac: { label: "Lilac", ...base, C: "#6c4fa3", c: "#8f76c2", s: "#4a3474", B: "#ece4fa", b: "#d0c2ee", k: "#faf7ff", h: "#4a3474", m: "#4a3474", o: "#33244f", p: "#f4a9c8" },
  mint: { label: "Mint", ...base, C: "#1f7a6b", c: "#3aa592", s: "#135247", B: "#d8f3ec", b: "#aee3d6", k: "#f2fbf8", h: "#135247", m: "#135247", o: "#0e3b33" },
  sun: { label: "Sun", ...base, C: "#c98a12", c: "#e8b040", s: "#7a520a", B: "#fff2cc", b: "#f2d98e", k: "#fffaea", h: "#7a520a", m: "#7a520a", o: "#4d3406", p: "#f6a98d" },
  snow: { label: "Snow", ...base, C: "#8e97aa", c: "#c3cad7", s: "#5f6779", B: "#ffffff", b: "#e4e8ee", k: "#ffffff", h: "#5f6779", m: "#3a4050", o: "#3a4050", p: "#f8c2cc" },
  cocoa: { label: "Cocoa", ...base, C: "#3b2a22", c: "#5c4436", s: "#2a1d17", B: "#c9ab92", b: "#a98a72", k: "#e6d5c6", h: "#2a1d17", m: "#2a1d17", o: "#1d1410", p: "#e59a8f" },
  // Alternative: warm acorn colours like the first pixel acorn, drawn without an outline.
  classic: { label: "Classic", ...warm, C: "#7a4524", c: "#9c5d31", s: "#5e351b", B: "#d98643", b: "#b96a30", k: "#eaa96c", h: "#8a4a22", m: "#8a4a22", p: "#eea07a" },
  caramel: { label: "Caramel", ...warm, C: "#6b4226", c: "#8c5a35", s: "#4e2e1a", B: "#e0a15e", b: "#c2843f", k: "#f0c48e", h: "#7d4a26", m: "#7d4a26", p: "#f2a98a" },
  pumpkin: { label: "Pumpkin", ...warm, C: "#5d3a1a", c: "#7c5226", s: "#3f2711", B: "#ec8a3a", b: "#cc6e24", k: "#f6b070", h: "#8a4a1c", m: "#8a4a1c", p: "#f5a07d" },
  chestnut: { label: "Chestnut", ...warm, C: "#4a2a18", c: "#6a3d23", s: "#331c10", B: "#b8693a", b: "#97532a", k: "#d38d5e", h: "#5c3019", m: "#5c3019", p: "#dd8f78" },
  honey: { label: "Honey", ...warm, C: "#7a5320", c: "#9c6f2e", s: "#5a3c16", B: "#e8b25a", b: "#cb943e", k: "#f4d08e", h: "#8a5d22", m: "#8a5d22", p: "#f0a882" },
  maple: { label: "Maple", ...warm, C: "#6e2a1c", c: "#923b28", s: "#4d1c13", B: "#d9653f", b: "#b8502e", k: "#ec9a76", h: "#7f3220", m: "#7f3220", p: "#f29a8a" },
  toffee: { label: "Toffee", ...warm, C: "#5b3b2a", c: "#7a5440", s: "#3f281c", B: "#c98e5e", b: "#ab7448", k: "#e2b58e", h: "#6e4733", m: "#6e4733", p: "#e8a08c" },
  peach: { label: "Peach", ...warm, C: "#8a4f2e", c: "#ad6a43", s: "#643820", B: "#f2a874", b: "#d98b56", k: "#f8c9a4", h: "#9a5a34", m: "#9a5a34", p: "#f58f86" },
  cinnamon: { label: "Cinnamon", ...warm, C: "#5e2f1c", c: "#7f4329", s: "#421f12", B: "#c7713e", b: "#a85b2d", k: "#df9a6c", h: "#6e3720", m: "#6e3720", p: "#e78f7a" },
  ginger: { label: "Ginger", ...warm, C: "#3e2a1e", c: "#5a4030", s: "#2a1c14", B: "#e3874a", b: "#c46e33", k: "#f2ae7c", h: "#6b3f22", m: "#6b3f22", p: "#f2a07e" },
  unripe: { label: "Unripe", ...warm, C: "#5a4a22", c: "#78652f", s: "#3f3418", B: "#a8b05a", b: "#8a9244", k: "#c9cf86", h: "#5f5f2a", m: "#4f4f22", p: "#e6a08a" },
  night: { label: "Night", E: "#e5edff", W: "#2974d4", p: "#7d5a8c", C: "#0f1220", c: "#3e5aa2", s: "#0f1220", B: "#30364f", b: "#22273b", k: "#3e4563", h: "#8fc0ff", m: "#e5edff", o: "#0a0c16" },
} satisfies Record<string, Skin>;

export type SkinId = keyof typeof SKINS;

export function colorOf(c: Color, skin: Skin): string {
  return (skin as Record<string, string>)[c] ?? FX[c as keyof typeof FX];
}

// ---------- Body shapes ----------

/** Rows from y0 (default 5) down to 11, each a span [from, to] or a list of x positions. Eyes sit on rows 7 and 8. */
type Row = [number, number] | number[];
interface Shape {
  label: string;
  rows: Row[];
  feet: boolean;
  /** First row. Below 5 means the shape rises above the head line (a drop's tip). */
  y0?: number;
  /** Light pixels for a shine. */
  shine?: [number, number][];
}

export const SHAPES = {
  round: { label: "Round", feet: true, rows: [[3, 12], [2, 13], [2, 13], [2, 13], [2, 13], [3, 12], [4, 11]] },
  cube: { label: "Cube", feet: true, rows: [[2, 13], [2, 13], [2, 13], [2, 13], [2, 13], [2, 13], [2, 13]] },
  wide: { label: "Wide", feet: true, rows: [[2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [3, 12]] },
  pear: { label: "Pear", feet: true, rows: [[4, 11], [3, 12], [2, 13], [2, 13], [1, 14], [1, 14], [2, 13]] },
  egg: { label: "Egg", feet: true, rows: [[4, 11], [3, 12], [2, 13], [2, 13], [2, 13], [3, 12], [5, 10]] },
  // A water drop: a pointed tip that rises above the head, a round heavy bottom and a shine.
  drop: {
    label: "Drop",
    feet: true,
    y0: 2,
    // One-pixel tip, a thin neck, then the sides bulge out fast (not a straight triangle).
    rows: [[8], [7, 8], [6, 9], [5, 10], [3, 12], [2, 13], [2, 13], [2, 13], [2, 13], [3, 12]],
    shine: [[6, 4], [5, 5], [4, 6]],
  },
  bean: { label: "Bean", feet: true, rows: [[3, 11], [2, 12], [2, 13], [2, 13], [3, 13], [3, 12], [5, 11]] },
  ghost: { label: "Ghost", feet: false, rows: [[3, 12], [2, 13], [2, 13], [2, 13], [2, 13], [2, 13], [2, 3, 4, 6, 7, 8, 9, 11, 12, 13]] },
} satisfies Record<string, Shape>;

export type ShapeId = keyof typeof SHAPES;

const rowCells = (r: Row): number[] =>
  r.length === 2 && r[1]! - r[0]! > 1 ? Array.from({ length: r[1]! - r[0]! + 1 }, (_, i) => r[0]! + i) : [...r];

// ---------- Toppers ----------

interface Top {
  label: string;
  y0: number;
  rows: string[];
  /** Round off the head with one more row of body above row 5. */
  dome: boolean;
}

export const TOPS = {
  acorn: { label: "Acorn cap", dome: false, y0: 0, rows: [
    "........s.......",
    ".......ss.......",
    "....CCCCCCCC....",
    "...CcCcCcCcCC...",
    "..CCCCCCCCCCCC..",
  ] },
  beanie: { label: "Beanie", dome: false, y0: 0, rows: [
    ".......kk.......",
    ".....CCCCCC.....",
    "....CCCCCCCC....",
    "...CCCCCCCCCC...",
    "..cccccccccccc..",
  ] },
  sprout: { label: "Sprout", dome: true, y0: 0, rows: [
    "....FFF..FFF....",
    ".....FFffFF.....",
    ".......ff.......",
    ".......ff.......",
  ] },
  cat: { label: "Cat ears", dome: true, y0: 2, rows: [
    "..CC........CC..",
    "..CqC......CqC..",
    "..CCC......CCC..",
  ] },
  bunny: { label: "Bunny ears", dome: true, y0: -3, rows: [
    "....CC....CC....",
    "....Cq....qC....",
    "....Cq....qC....",
    "....Cq....qC....",
    "....Cq....qC....",
    "....Cq....qC....",
    "....CC....CC....",
  ] },
  antenna: { label: "Antennas", dome: true, y0: 0, rows: [
    "...cc......cc...",
    "...cc......cc...",
    ".....C....C.....",
    "......C..C......",
  ] },
  crown: { label: "Crown", dome: false, y0: 1, rows: [
    "....y..yy..y....",
    "....yy.yy.yy....",
    "....yyyyyyyy....",
    "....yyRyyRyy....",
  ] },
  horns: { label: "Horns", dome: true, y0: 1, rows: [
    "..n..........n..",
    "..nn........nn..",
    "...nn......nn...",
  ] },
  mushroom: { label: "Mushroom", dome: false, y0: 0, rows: [
    ".....CCCCCC.....",
    "...CCwwCCCCCC...",
    "..CCCwwCCCwwCC..",
    ".CCCCCCCCCwwCCC.",
    ".CCCCCCCCCCCCCC.",
  ] },
  hair: { label: "Hair", dome: false, y0: 1, rows: [
    ".........CC.....",
    "........CC......",
    ".....CCCCCC.....",
    "...CCCcCCcCCC...",
  ] },
  party: { label: "Party hat", dome: true, y0: -3, rows: [
    ".......kk.......",
    ".......cC.......",
    ".......Cc.......",
    "......cCcC......",
    "......CcCc......",
    ".....cCcCcC.....",
    ".....CcCcCc.....",
  ] },
  headphones: { label: "Headphones", dome: true, y0: 2, rows: [
    ".....CCCCCC.....",
    "...CC......CC...",
    "..C..........C..",
    ".CC..........CC.",
    ".cC..........Cc.",
    ".cC..........Cc.",
    ".CC..........CC.",
  ] },
  leaf: { label: "Leaf", dome: true, y0: 0, rows: [
    ".........FF.....",
    "........FFFF....",
    ".......fFFF.....",
    ".......f........",
  ] },
  halo: { label: "Halo", dome: true, y0: -1, rows: [
    ".....yyyyyy.....",
    "....y......y....",
    ".....yyyyyy.....",
  ] },
  propeller: { label: "Propeller", dome: false, y0: 0, rows: [
    "...RRRR.aaaa....",
    ".......yy.......",
    ".....CCCCCC.....",
    "....CcCCCCcC....",
    "...CCCCCCCCCC...",
  ] },
  bow: { label: "Bow", dome: true, y0: 2, rows: [
    "........RR.RR...",
    "........RRRRR...",
    "........RR.RR...",
  ] },
  none: { label: "Nothing", dome: true, y0: 0, rows: [] },
} satisfies Record<string, Top>;

export type TopId = keyof typeof TOPS;

// ---------- Face patterns ----------

export const PATTERNS = {
  none: { label: "Plain" },
  muzzle: { label: "Muzzle" },
  spots: { label: "Spots" },
  blush: { label: "Big blush" },
  freckles: { label: "Freckles" },
} as const;

export type PatternId = keyof typeof PATTERNS;

// ---------- Putting it together ----------

export interface AcornLook {
  shape: ShapeId;
  top: TopId;
  skin: SkinId;
  pattern: PatternId;
}

export const DEFAULT_LOOK: AcornLook = { shape: "round", top: "acorn", skin: "ink", pattern: "none" };

export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[];
export const TOP_IDS = Object.keys(TOPS) as TopId[];
/** Our app's colours (the Looks tab). */
export const SKIN_IDS: SkinId[] = ["ink", "navy", "moss", "berry", "ember", "sky", "slate", "lilac", "mint", "sun", "snow", "cocoa", "night"];
/** Warm acorn colours with no outline (the Alternative tab). */
export const ALT_SKIN_IDS: SkinId[] = ["classic", "caramel", "pumpkin", "chestnut", "honey", "maple", "toffee", "peach", "cinnamon", "ginger", "unripe"];
export const ALT_LOOK: AcornLook = { shape: "round", top: "acorn", skin: "classic", pattern: "none" };
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];
export const looksWith = (skins: SkinId[]) => SHAPE_IDS.length * TOP_IDS.length * skins.length * PATTERN_IDS.length;
export const LOOK_COUNT = looksWith(SKIN_IDS);

export const lookId = (l: AcornLook) => `${l.shape}.${l.top}.${l.skin}.${l.pattern}`;

export function parseLookId(id: string): AcornLook | null {
  const [shape, top, skin, pattern] = id.split(".");
  if (!(shape! in SHAPES && top! in TOPS && skin! in SKINS && pattern! in PATTERNS)) return null;
  return { shape, top, skin, pattern } as AcornLook;
}

/** A small seeded random, so "page 3 of random looks" is the same every time. */
export function randomLooks(seed: number, count: number, skins: SkinId[] = SKIN_IDS): AcornLook[] {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]!;
  return Array.from({ length: count }, () => ({
    shape: pick(SHAPE_IDS),
    top: pick(TOP_IDS),
    skin: pick(skins),
    pattern: pick(PATTERN_IDS),
  }));
}

/** The body, pattern and topper for a look. Feet, face and arms are added per frame. */
export function buildBody(look: AcornLook): Px[] {
  const shape = SHAPES[look.shape];
  const cells = new Map<string, Px>();
  const put = (x: number, y: number, c: Color) => cells.set(`${x},${y}`, [x, y, c]);
  const isBody = (x: number, y: number) => cells.get(`${x},${y}`)?.[2] === "B";

  const y0 = "y0" in shape ? shape.y0 : 5;
  const rows = shape.rows.map(rowCells);
  rows.forEach((xs, i) => {
    const y = y0 + i;
    const last = i === rows.length - 1;
    xs.forEach((x, j) => put(x, y, last && shape.feet && (j === 0 || j === xs.length - 1) ? "b" : "B"));
  });

  const top = TOPS[look.top];
  if (top.dome && y0 === 5) {
    const first = rows[0]!;
    for (let x = first[0]! + 1; x <= first[first.length - 1]! - 1; x++) put(x, 4, "B");
  }

  // Cheeks, then the pattern, only where there is body underneath.
  const paint = (pts: [number, number][], c: Color) => pts.forEach(([x, y]) => isBody(x, y) && put(x, y, c));
  paint([[3, 9], [12, 9]], "p");
  if ("shine" in shape) paint(shape.shine, "k");
  switch (look.pattern) {
    case "muzzle":
      paint([[6, 9], [7, 9], [8, 9], [9, 9], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [7, 11], [8, 11]], "k");
      break;
    case "spots":
      paint([[3, 6], [12, 6], [11, 11], [4, 11], [13, 8], [2, 8]], "b");
      break;
    case "blush":
      paint([[2, 9], [3, 9], [3, 10], [12, 9], [13, 9], [12, 10]], "p");
      break;
    case "freckles":
      paint([[3, 10], [4, 10], [11, 10], [12, 10]], "b");
      break;
  }

  for (const [x, y, c] of grid(top.rows, top.y0)) put(x, y, c);
  return [...cells.values()];
}

/** One ring of outline colour around a set of pixels. */
export function outline(pixels: Px[]): Px[] {
  const filled = new Set(pixels.map(([x, y]) => `${x},${y}`));
  const ring = new Map<string, Px>();
  for (const [x, y] of pixels) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const k = `${x + dx},${y + dy}`;
      if (!filled.has(k)) ring.set(k, [x + dx, y + dy, "o"]);
    }
  }
  return [...ring.values()];
}
