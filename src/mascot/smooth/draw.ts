/**
 * Draws the smooth mascot. Same 26 x 22 layout as the pixel one, at 10 units per pixel
 * (a 260 x 220 canvas), so the two swap in place. Uses the same looks: shapes, toppers,
 * colour sets and patterns.
 */
import { FX } from "../pixels";
import { SKINS, type AcornLook, type ShapeId, type Skin, type TopId } from "../looks";
import {
  chain,
  circle,
  ellipse,
  heart,
  I,
  leaf,
  move,
  P,
  rotateAt,
  rrect,
  scaleAt,
  sparkle,
  star,
  toD,
  transform,
  type Contour,
  type Mat,
  type Shape,
} from "./geom";
import type { SEye, SExtra, SMouth, SPose } from "./motion";

export const SMOOTH_CANVAS = { w: 260, h: 220 } as const;

/** One shape as an SVG path. Strokes sit under fills (paint-order), so outlines never cover what they wrap. */
export function shapeSvg(s: Shape): string {
  const a = [`d="${toD(s.c)}"`, `fill="${s.fill ?? "none"}"`];
  if (s.stroke) a.push(`stroke="${s.stroke}"`, `stroke-width="${s.width ?? 4}"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `paint-order="stroke"`);
  if (s.opacity !== undefined && s.opacity < 1) a.push(`opacity="${Math.max(0, Math.round(s.opacity * 1000) / 1000)}"`);
  return `<path ${a.join(" ")}/>`;
}

const CX = 130;
const GROUND = 203;
const EYE_Y = 160;
const EYE_X = 30; // from the middle
const MOUTH_Y = 181;

// ---------- Body shapes ----------

const BODIES: Record<ShapeId, { c: () => Contour[]; top: number; shine: [number, number, number] }> = {
  round: { top: 128, shine: [100, 143, -28], c: () => new P().M(130, 128).C(166, 128, 190, 146, 190, 166).C(190, 186, 166, 199, 130, 199).C(94, 199, 70, 186, 70, 166).C(70, 146, 94, 128, 130, 128).Z().cs },
  cube: { top: 128, shine: [92, 142, -20], c: () => rrect(70, 128, 120, 71, 22) },
  wide: { top: 132, shine: [94, 146, -22], c: () => new P().M(130, 132).C(174, 132, 200, 146, 200, 168).C(200, 188, 172, 199, 130, 199).C(88, 199, 60, 188, 60, 168).C(60, 146, 86, 132, 130, 132).Z().cs },
  pear: { top: 126, shine: [112, 140, -40], c: () => new P().M(130, 126).C(154, 126, 168, 140, 172, 154).C(178, 168, 194, 176, 192, 188).C(190, 198, 166, 200, 130, 200).C(94, 200, 70, 198, 68, 188).C(66, 176, 82, 168, 88, 154).C(92, 140, 106, 126, 130, 126).Z().cs },
  egg: { top: 124, shine: [106, 140, -38], c: () => new P().M(130, 124).C(160, 124, 186, 150, 186, 172).C(186, 190, 162, 200, 130, 200).C(98, 200, 74, 190, 74, 172).C(74, 150, 100, 124, 130, 124).Z().cs },
  drop: {
    top: 112,
    shine: [112, 132, -52],
    c: () => new P().M(130, 98).C(134, 112, 152, 126, 170, 140).C(186, 152, 192, 166, 190, 178).C(188, 194, 164, 200, 130, 200).C(96, 200, 72, 194, 70, 178).C(68, 166, 74, 152, 90, 140).C(108, 126, 126, 112, 130, 98).Z().cs,
  },
  bean: { top: 128, shine: [104, 142, -20], c: () => new P().M(122, 129).C(152, 125, 176, 130, 186, 148).C(195, 166, 188, 188, 166, 196).C(146, 203, 110, 202, 90, 195).C(70, 187, 66, 166, 74, 150).C(82, 136, 100, 131, 122, 129).Z().cs },
  ghost: {
    top: 128,
    shine: [98, 144, -28],
    c: () => {
      const p = new P().M(130, 128).C(168, 128, 190, 148, 190, 168).L(190, 198);
      for (let k = 0; k < 4; k++) {
        const x = 190 - k * 30;
        p.C(x - 6, 210, x - 24, 210, x - 30, 198);
      }
      return p.L(70, 168).C(70, 148, 92, 128, 130, 128).Z().cs;
    },
  },
};

const bodyCache = new Map<ShapeId, Contour[]>();
const bodyOf = (id: ShapeId) => bodyCache.get(id) ?? bodyCache.set(id, BODIES[id].c()).get(id)!;

// ---------- Toppers ----------

type Draw = (out: Shape[], t: number) => void;
interface Topper {
  /** Drawn behind the body (ears). */
  back?: Draw;
  front?: Draw;
}

function tops(skin: Skin): Record<TopId, Topper> {
  const line = skin.flat ? undefined : skin.o;
  const fill = (c: Contour[], color: string, stroke = line, width = 6): Shape => ({ c, fill: color, stroke, width });
  const mirror = (c: Contour[]) => transform(c, scaleAt(-1, 1, CX, 0));
  const both = (out: Shape[], c: Contour[], color: string, stroke = line) => out.push(fill(c, color, stroke), fill(mirror(c), color, stroke));

  return {
    acorn: {
      front: (out) => {
        // Sits a little higher than the body top so the brim clears the eyes.
        const c: Shape[] = [];
        c.push(fill(new P().M(127, 104).C(126, 94, 128, 86, 135, 80).L(141, 85).C(136, 90, 135, 96, 136, 104).Z().cs, skin.s));
        c.push(fill(new P().M(64, 146).C(62, 118, 92, 100, 130, 100).C(168, 100, 198, 118, 196, 146).C(186, 153, 74, 153, 64, 146).Z().cs, skin.C));
        // The cap's little scales.
        for (const [x, y] of [[96, 122], [116, 114], [138, 113], [160, 119], [178, 132], [84, 137], [106, 134], [128, 130], [150, 132], [170, 142], [118, 145], [142, 146], [96, 146]] as const) {
          c.push({ c: ellipse(x, y, 6, 3.4), fill: skin.c });
        }
        for (const sh of c) out.push({ ...sh, c: transform(sh.c, move(0, -5)) });
      },
    },
    beanie: {
      front: (out) => {
        out.push(fill(new P().M(72, 140).C(72, 110, 98, 96, 130, 96).C(162, 96, 188, 110, 188, 140).Z().cs, skin.C));
        for (const x of [96, 113, 130, 147, 164]) out.push({ c: rrect(x - 2, 104 + Math.abs(x - 130) / 4, 4, 28 - Math.abs(x - 130) / 4, 2), fill: skin.c });
        out.push(fill(rrect(67, 130, 126, 18, 9), skin.c));
        out.push(fill(circle(130, 92, 10), skin.k));
      },
    },
    sprout: {
      front: (out, t) => {
        const sway = 4 * Math.sin(t * 2.2);
        out.push({ c: new P().M(130, 132).C(130, 120, 129, 112, 131 + sway * 0.3, 102).cs, stroke: FX.f, width: 5 });
        out.push(fill(leaf(131 + sway * 0.3, 104, 26, 9, -150 + sway), FX.F));
        out.push(fill(leaf(131 + sway * 0.3, 104, 28, 10, -30 + sway), FX.F));
      },
    },
    cat: {
      back: (out) => {
        both(out, new P().M(78, 150).L(84, 106).Q(86, 99, 92, 104).L(116, 134).Z().cs, skin.C);
        both(out, new P().M(88, 136).L(90, 116).L(104, 132).Z().cs, FX.q, undefined);
      },
    },
    bunny: {
      back: (out, t) => {
        const flop = 3 * Math.sin(t * 1.7);
        const ear = transform(ellipse(108, 92, 11, 34), rotateAt(-10 + flop, 108, 126));
        const inner = transform(ellipse(108, 96, 5, 24), rotateAt(-10 + flop, 108, 126));
        both(out, ear, skin.C);
        both(out, inner, FX.q, undefined);
      },
    },
    antenna: {
      front: (out, t) => {
        const bob = 3 * Math.sin(t * 3.1);
        for (const s of [-1, 1]) {
          const x = CX + s * 18;
          out.push({ c: new P().M(x, 132).Q(x + s * 4, 112, x + s * 12 + bob * s * 0.4, 98).cs, stroke: line ?? skin.C, width: 4 });
          out.push(fill(circle(x + s * 12 + bob * s * 0.4, 96, 8), skin.c));
        }
      },
    },
    crown: {
      front: (out) => {
        out.push(fill(new P().M(96, 136).L(92, 104).L(111, 120).L(130, 98).L(149, 120).L(168, 104).L(164, 136).Z().cs, FX.y));
        for (const [x, y] of [[92, 101], [130, 95], [168, 101]] as const) out.push(fill(circle(x, y, 4.5), FX.y));
        out.push({ c: circle(113, 127, 4), fill: FX.R }, { c: circle(130, 125, 4.5), fill: FX.R }, { c: circle(147, 127, 4), fill: FX.R });
      },
    },
    horns: {
      front: (out) => both(out, new P().M(88, 140).C(76, 130, 74, 112, 82, 98).C(86, 112, 96, 124, 104, 132).Z().cs, FX.n),
    },
    mushroom: {
      front: (out) => {
        out.push(fill(new P().M(52, 150).C(50, 112, 90, 88, 130, 88).C(170, 88, 210, 112, 208, 150).C(190, 158, 70, 158, 52, 150).Z().cs, skin.C));
        for (const [x, y, r] of [[102, 112, 9], [148, 104, 7], [178, 130, 8], [78, 136, 6], [130, 132, 5]] as const) out.push({ c: circle(x, y, r), fill: FX.w });
      },
    },
    hair: {
      front: (out, t) => {
        const sway = 2 * Math.sin(t * 2);
        out.push(fill(new P().M(98, 136).C(102, 114, 120, 104, 140, 108).C(134, 96 + sway, 142, 86, 154 + sway, 82).C(148, 94, 152, 104, 162, 112).C(172, 122, 166, 134, 162, 138).C(140, 130, 118, 130, 98, 136).Z().cs, skin.C));
        out.push({ c: new P().M(116, 124).Q(128, 114, 142, 118).cs, stroke: skin.c, width: 3 });
      },
    },
    party: {
      front: (out) => {
        const m = rotateAt(-8, 130, 134);
        out.push(fill(transform(new P().M(104, 134).L(130, 68).L(156, 134).Z().cs, m), skin.C));
        out.push({ c: transform(new P().M(116, 104).L(141, 98).L(146, 110).L(112, 116).Z().cs, m), fill: skin.c });
        out.push({ c: transform(new P().M(108, 124).L(150, 114).L(153, 124).L(106, 132).Z().cs, m), fill: skin.c });
        out.push(fill(transform(circle(130, 68, 8), m), skin.k));
      },
    },
    headphones: {
      front: (out) => {
        if (line) out.push({ c: new P().M(66, 156).C(60, 92, 200, 92, 194, 156).cs, stroke: line, width: 13 });
        out.push({ c: new P().M(66, 156).C(60, 92, 200, 92, 194, 156).cs, stroke: skin.C, width: 8 });
        both(out, rrect(54, 144, 22, 36, 10), skin.C);
        both(out, rrect(59, 150, 9, 24, 4), skin.c, undefined);
      },
    },
    leaf: {
      front: (out, t) => {
        const sway = 5 * Math.sin(t * 1.9);
        out.push({ c: new P().M(130, 132).Q(131, 120, 136, 112).cs, stroke: FX.f, width: 5 });
        out.push(fill(leaf(136, 113, 40, 13, -50 + sway), FX.F));
        out.push({ c: transform(new P().M(0, 0).L(30, 0).cs, chain(move(136, 113), rotateAt(-50 + sway, 0, 0))), stroke: FX.f, width: 2 });
      },
    },
    halo: {
      front: (out, t) => {
        const y = 102 + 3 * Math.sin(t * 2.4);
        out.push({ c: ellipse(130, y, 30, 8), stroke: FX.y, width: 6 });
      },
    },
    propeller: {
      front: (out, t) => {
        out.push(fill(new P().M(96, 136).C(96, 112, 112, 104, 130, 104).C(148, 104, 164, 112, 164, 136).Z().cs, skin.C));
        out.push({ c: rrect(108, 116, 44, 5, 2.5), fill: skin.c });
        out.push(fill(rrect(127, 86, 6, 20, 3), FX.y));
        const w = Math.cos(t * 2 * Math.PI * 1.5);
        out.push(fill(ellipse(130 - 14 * w, 86, 14 * Math.abs(w) + 1, 4.5), FX.R));
        out.push(fill(ellipse(130 + 14 * w, 86, 14 * Math.abs(w) + 1, 4.5), FX.a));
        out.push(fill(circle(130, 86, 4), FX.y));
      },
    },
    bow: {
      front: (out) => {
        out.push(fill(new P().M(160, 124).L(142, 112).Q(138, 124, 142, 136).Z().cs, FX.R));
        out.push(fill(new P().M(160, 124).L(178, 112).Q(182, 124, 178, 136).Z().cs, FX.R));
        out.push(fill(circle(160, 124, 5.5), FX.R));
      },
    },
    none: {},
  };
}

// ---------- Face ----------

function eye(out: Shape[], kind: SEye, cx: number, side: -1 | 1, open: number, look: [number, number], t: number, skin: Skin) {
  const E = skin.E;
  const x = cx + look[0] * 5;
  const y = EYE_Y + look[1] * 4;
  const stroke = (c: Contour[], w = 4.5): Shape => ({ c, stroke: E, width: w });
  const ball = (rx: number, ry: number, shine = 3.2) => {
    const h = Math.max(1.2, ry * open);
    if (open < 0.18) {
      out.push(stroke(new P().M(x - rx, y + 1).Q(x, y + 6, x + rx, y + 1).cs));
      return;
    }
    out.push({ c: ellipse(x, y + (ry - h) * 0.5, rx, h), fill: E });
    if (open > 0.45 && shine) out.push({ c: circle(x + rx * 0.32 - look[0], y - h * 0.38 - look[1], shine), fill: skin.W });
  };
  switch (kind) {
    case "open":
      return ball(8.5, 11);
    case "closed":
      return out.push(stroke(new P().M(x - 9, y + 1).Q(x, y + 7, x + 9, y + 1).cs));
    case "half": {
      ball(8.5, 11 * 0.6, 2.6);
      if (open >= 0.18) out.push(stroke(new P().M(x - 10, y - 4).Q(x, y - 7, x + 10, y - 4).cs, 3.5));
      return;
    }
    case "happy":
      return out.push(stroke(new P().M(x - 9, y + 4).Q(x, y - 9, x + 9, y + 4).cs, 5));
    case "big":
      return ball(10, 13.5, 4.2);
    case "heart":
      return out.push({ c: heart(x, y, 22 * Math.max(0.3, open)), fill: FX.R });
    case "angry":
    case "sad": {
      ball(8.5, 11);
      // Brow: lower toward the middle when angry, toward the outside when sad.
      const inward = kind === "angry" ? 1 : -1;
      const a = y - 17;
      const inner: [number, number] = [x - side * 9, a + 4 * inward];
      const outer: [number, number] = [x + side * 9, a - 4 * inward];
      return out.push(stroke(new P().M(...inner).L(...outer).cs, 4.5));
    }
    case "focused":
      return ball(8.5, 7.5, 2.4);
    case "tiny":
      return out.push({ c: circle(x, y + 3, 3.6), fill: E });
    case "orbit": {
      out.push({ c: ellipse(x, y, 8.5, 11), fill: E });
      const a = t * 2 * Math.PI * 1.25 + (side > 0 ? Math.PI : 0);
      return out.push({ c: circle(x + 4 * Math.cos(a), y + 5 * Math.sin(a), 3), fill: skin.W });
    }
  }
}

function mouth(out: Shape[], kind: SMouth, open: number, look: [number, number], skin: Skin) {
  const x = CX + look[0] * 3;
  const y = MOUTH_Y + look[1] * 2.5;
  const line = (c: Contour[], w = 4): Shape => ({ c, stroke: skin.m, width: w });
  switch (kind) {
    case "small":
      return out.push(line(new P().M(x - 5, y - 1).Q(x, y + 3, x + 5, y - 1).cs, 3.5));
    case "smile":
      return out.push(line(new P().M(x - 11, y - 3).Q(x, y + 9, x + 11, y - 3).cs));
    case "grin":
      out.push({ c: new P().M(x - 12, y - 4).L(x + 12, y - 4).Q(x + 12, y + 11, x, y + 11).Q(x - 12, y + 11, x - 12, y - 4).Z().cs, fill: skin.E });
      return out.push({ c: ellipse(x, y + 6, 6.5, 3.6), fill: FX.r });
    case "o":
      return out.push({ c: ellipse(x, y + 1, 5.5, 7), fill: skin.E });
    case "frown":
      return out.push(line(new P().M(x - 9, y + 5).Q(x, y - 5, x + 9, y + 5).cs));
    case "flat":
      return out.push(line(new P().M(x - 9, y + 1).L(x + 9, y + 1).cs));
    case "wavy":
      return out.push(line(new P().M(x - 11, y + 2).Q(x - 5.5, y - 4, x, y + 2).Q(x + 5.5, y + 8, x + 11, y + 2).cs, 3.5));
    case "talk": {
      const h = 1.5 + 7 * open;
      out.push({ c: ellipse(x, y + 1, 7.5, h), fill: skin.E });
      if (h > 5) out.push({ c: ellipse(x, y + 1 + h * 0.45, 4.5, h * 0.35), fill: FX.r });
      return;
    }
    case "dot":
      return out.push({ c: circle(x, y, 2.8), fill: skin.m });
  }
}

// ---------- Effects ----------

const Z = (x: number, y: number, s: number) => new P().M(x - s, y - s).L(x + s, y - s).L(x - s, y + s).L(x + s, y + s).cs;
const fade = (p: number) => Math.min(1, p * 5, (1 - p) * 4);

function extra(out: Shape[], e: SExtra, t: number) {
  const K = FX.K;
  switch (e.kind) {
    case "zzz":
      for (let k = 0; k < 3; k++) {
        const p = (e.p + k / 3) % 1;
        out.push({ c: Z(184 + p * 34 + 6 * Math.sin(p * 6), 128 - p * 92, 4 + p * 6), stroke: FX.z, width: 3.2, opacity: fade(p) });
      }
      return;
    case "think": {
      const grow = (a: number) => Math.min(1, Math.max(0, (e.p - a) / 0.15));
      const dots: [number, number, number, number][] = [[178, 122, 3.5, 0], [190, 106, 5, 0.1]];
      for (const [x, y, r, a] of dots) if (grow(a) > 0) out.push({ c: circle(x, y, r * grow(a)), fill: FX.w, stroke: K, width: 4.5 });
      const g = grow(0.2);
      if (g > 0) {
        const puffs: [number, number, number][] = [[200, 74, 14], [220, 64, 16], [240, 74, 13], [212, 84, 13], [232, 86, 12]];
        for (const [x, y, r] of puffs) out.push({ c: circle(x, y, (r + 2.5) * g), fill: K });
        for (const [x, y, r] of puffs) out.push({ c: circle(x, y, r * g), fill: FX.w });
        for (let k = 0; k < 3; k++) {
          const on = e.p > 0.45 + k * 0.15;
          if (on) out.push({ c: circle(208 + k * 11, 76, 2.8), fill: K, opacity: 0.6 + 0.4 * Math.sin(t * 6 + k) });
        }
      }
      return;
    }
    case "bulb": {
      const s = e.p < 0.25 ? 1.25 * Math.sin((e.p / 0.25) * (Math.PI / 2)) + 0 : 1 + 0.06 * Math.sin(e.p * 20) * (1 - e.p);
      const m = scaleAt(Math.min(1.15, s), Math.min(1.15, s), 130, 72);
      out.push({ c: transform(rrect(123, 80, 14, 10, 3), m), fill: FX.g });
      out.push({ c: transform(circle(130, 70, 14), m), fill: FX.y, stroke: FX.K, width: 4.5 });
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI + (k * Math.PI) / 5;
        const r0 = 22 * s;
        const r1 = r0 + 6 + 3 * Math.sin(t * 8 + k);
        out.push({ c: new P().M(130 + Math.cos(a) * r0, 70 + Math.sin(a) * r0).L(130 + Math.cos(a) * r1, 70 + Math.sin(a) * r1).cs, stroke: FX.y, width: 3.5, opacity: Math.min(1, e.p * 4) });
      }
      return;
    }
    case "bang":
      out.push({ c: rrect(201, 76, 9, 26, 4.5), fill: FX.R }, { c: circle(205.5, 111, 5), fill: FX.R });
      return;
    case "question":
      out.push({ c: new P().M(196, 84).C(196, 70, 218, 70, 218, 84).C(218, 94, 207, 94, 207, 104).cs, stroke: K, width: 5 });
      out.push({ c: circle(207, 114, 3.6), fill: K });
      return;
    case "sweat": {
      const y = 140 + 14 * e.p;
      out.push({ c: new P().M(186, y - 10).C(190, y - 3, 193, y, 193, y + 3).C(193, y + 8, 179, y + 8, 179, y + 3).C(179, y, 182, y - 3, 186, y - 10).Z().cs, fill: FX.d, opacity: fade(e.p) });
      return;
    }
    case "tear": {
      const y = 172 + 28 * e.p * e.p;
      out.push({ c: new P().M(96, y - 8).C(99, y - 3, 101, y, 101, y + 2).C(101, y + 6, 91, y + 6, 91, y + 2).C(91, y, 93, y - 3, 96, y - 8).Z().cs, fill: FX.d, opacity: fade(e.p) });
      return;
    }
    case "hearts":
      for (let k = 0; k < 2; k++) {
        const p = (e.p + k / 2) % 1;
        out.push({ c: heart(196 + 10 * Math.sin(p * 7 + k), 132 - p * 86, 12 + 6 * p), fill: FX.R, opacity: fade(p) });
      }
      return;
    case "sparkles": {
      const spots: [number, number][] = [[56, 118], [206, 104], [218, 166]];
      spots.forEach(([x, y], k) => {
        const s = Math.max(0, Math.sin(((e.p + k / 3) % 1) * Math.PI));
        if (s > 0.05) out.push({ c: sparkle(x, y, 10 * s), fill: FX.y });
      });
      return;
    }
    case "notes":
      for (let k = 0; k < 2; k++) {
        const p = (e.p + k / 2) % 1;
        const x = 200 + 12 * Math.sin(p * 6 + k * 2);
        const y = 140 - p * 80;
        out.push({ c: ellipse(x, y, 5.5, 4.2), fill: K, opacity: fade(p) });
        out.push({ c: new P().M(x + 5, y).L(x + 5, y - 20).Q(x + 12, y - 16, x + 13, y - 9).cs, stroke: K, width: 2.8, opacity: fade(p) });
      }
      return;
    case "steam":
      for (const s of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const p = (e.p + k / 2) % 1;
          out.push({ c: circle(CX + s * (44 + 10 * p), 124 - 34 * p, 5 + 8 * p), fill: FX.g, opacity: 0.85 * fade(p) });
        }
      }
      return;
    case "speed":
      for (let k = 0; k < 3; k++) {
        const len = 16 + 10 * Math.sin((e.p + k * 0.3) * 2 * Math.PI);
        out.push({ c: new P().M(48 - len, 146 + k * 18).L(48, 146 + k * 18).cs, stroke: FX.g, width: 3.5 });
      }
      return;
    case "kick":
    case "dust": {
      const p = e.p;
      const xs = e.kind === "dust" ? [96, 164] : [80];
      for (const x of xs) {
        for (let k = 0; k < 2; k++) {
          const dir = e.kind === "dust" ? (x < CX ? -1 : 1) : -1;
          out.push({ c: circle(x + dir * (6 + 16 * p) + k * dir * 8, 206 - 4 * p - k * 3, 4 + 5 * p), fill: FX.g, opacity: 0.9 * (1 - p) });
        }
      }
      return;
    }
    case "waveLines": {
      const x = 222;
      for (let k = 0; k < 2; k++) {
        const r = 10 + k * 8;
        out.push({ c: new P().M(x + r * 0.2, 112 - r).Q(x + r * 1.1, 112, x + r * 0.2, 112 + r).cs, stroke: FX.g, width: 3 });
      }
      return;
    }
    case "stars":
      for (let k = 0; k < 3; k++) {
        const a = (e.p + k / 3) * 2 * Math.PI;
        const z = Math.sin(a);
        out.push({ c: star(CX + 44 * Math.cos(a), 114 + 10 * z, 7 + 2 * z), fill: FX.y });
      }
      return;
    case "laptop": {
      // Seen from the front, like the pixel one: the back of the open lid with a logo, and the deck.
      out.push({ c: rrect(72, 186, 116, 24, 6), fill: FX.L });
      out.push({ c: circle(130, 198, 4.5), fill: e.glow > 0.5 ? FX.w : FX.l, opacity: 0.6 + 0.4 * e.glow });
      out.push({ c: rrect(42, 208, 176, 8, 4), fill: FX.l });
      return;
    }
    case "code": {
      const glyphs = [
        new P().M(6, 0).L(0, 6).L(6, 12).cs,
        new P().M(8, 0).L(2, 12).cs,
        new P().M(0, 0).L(6, 6).L(0, 12).cs,
      ];
      for (let k = 0; k < 3; k++) {
        const p = (e.p + k / 3) % 1;
        const left = k % 2 === 0;
        out.push({ c: transform(glyphs[k]!, move(left ? 28 + 6 * p : 222 - 6 * p, 160 - 60 * p)), stroke: FX.z, width: 3, opacity: fade(p) });
      }
      return;
    }
  }
}

// ---------- Putting it together ----------

export interface DrawOptions {
  t: number;
  facing?: "left" | "right";
}

/** Every shape of one moment, back to front, on the 260 x 220 canvas. */
export function drawSmooth(look: AcornLook, pose: SPose, { t, facing = "right" }: DrawOptions): Shape[] {
  const skin: Skin = SKINS[look.skin];
  const line = skin.flat ? undefined : skin.o;
  const body = BODIES[look.shape];
  const topper = tops(skin)[look.top];
  const out: Shape[] = [];
  const add = (from: number, m: Mat) => {
    for (let k = from; k < out.length; k++) out[k] = { ...out[k]!, c: transform(out[k]!.c, m) };
  };

  // Everything: facing, turning, sideways and up and down.
  const all = chain(
    facing === "left" ? scaleAt(-1, 1, CX, 0) : I,
    move(pose.dx, pose.allY),
    scaleAt(Math.sign(pose.turn) * Math.max(0.04, Math.abs(pose.turn)), 1, CX, 0),
  );
  // Body: lean round the feet, squash and stretch keeping its volume, bob.
  const sx = 1 + (1 - pose.squash) * 0.7;
  const bodyM = chain(all, move(0, pose.bodyY), rotateAt(pose.tilt, CX, GROUND), scaleAt(sx, pose.squash, CX, GROUND - 2));
  // Depth: eyes move most, the face a bit, the topper a little, so the head reads as round.
  const lk = pose.look;
  const faceM = chain(bodyM, move(lk[0] * 3, lk[1] * 2));
  const topM = chain(bodyM, move(lk[0] * 1.5, lk[1] * 1 + (body.top - 128)));

  // Feet, behind the body.
  if (pose.feet && look.shape !== "ghost") {
    const gap = 22 + pose.feetGap;
    const k = out.length;
    out.push({ c: ellipse(CX - gap + pose.footL[0], GROUND + pose.footL[1], 12, 7), fill: skin.b, stroke: line ?? skin.b, width: 6 });
    out.push({ c: ellipse(CX + gap + pose.footR[0], GROUND + pose.footR[1], 12, 7), fill: skin.b, stroke: line ?? skin.b, width: 6 });
    add(k, all);
  }

  // Toppers that sit behind the head.
  let k = out.length;
  topper.back?.(out, t);
  add(k, topM);

  // Body: outline and shade, then the lit body on top, shifted up and left so the shade shows bottom right.
  k = out.length;
  const outer = bodyOf(look.shape);
  out.push({ c: outer, fill: skin.b, stroke: line, width: 7 });
  out.push({ c: transform(outer, chain(move(-3, -4), scaleAt(0.955, 0.94, CX, 166))), fill: skin.B });
  const [shx, shy, sha] = body.shine;
  out.push({ c: transform(ellipse(shx, shy, 10, 4.5), rotateAt(sha, shx, shy)), fill: skin.k, opacity: 0.75 });
  add(k, bodyM);

  // Cheeks and pattern ride with the face.
  k = out.length;
  const blush = look.pattern === "blush";
  if (look.pattern === "muzzle") out.push({ c: ellipse(CX, 184, 24, 15), fill: skin.k });
  out.push({ c: ellipse(85, 178, blush ? 13 : 8, blush ? 7.5 : 5), fill: skin.p, opacity: 0.9 });
  out.push({ c: ellipse(175, 178, blush ? 13 : 8, blush ? 7.5 : 5), fill: skin.p, opacity: 0.9 });
  if (look.pattern === "spots") for (const [x, y, r] of [[92, 146, 6], [170, 145, 5], [80, 166, 4], [182, 168, 6], [160, 192, 5], [100, 191, 4]] as const) out.push({ c: circle(x, y, r), fill: skin.b });
  if (look.pattern === "freckles") for (const [x, y] of [[80, 186], [87, 183], [93, 187], [167, 187], [173, 183], [180, 186]] as const) out.push({ c: circle(x, y, 2), fill: skin.b });
  add(k, faceM);

  // Topper in front.
  k = out.length;
  topper.front?.(out, t);
  add(k, topM);

  // Eyes and mouth.
  k = out.length;
  eye(out, pose.eyeL, CX - EYE_X, -1, pose.eyeOpen, lk, t, skin);
  eye(out, pose.eyeR, CX + EYE_X, 1, pose.eyeOpen, lk, t, skin);
  mouth(out, pose.mouth, pose.mouthOpen, lk, skin);
  add(k, faceM);

  // Arms: round capsules from the shoulders. 0 hangs down, 90 is out, 180 is up, below 0 reaches in front.
  k = out.length;
  for (const [s, a] of [[-1, pose.armL], [1, pose.armR]] as const) {
    const sx0 = CX + s * 56;
    const sy0 = 172;
    const r = (a * Math.PI) / 180;
    const len = 26;
    const ex = sx0 + s * Math.sin(r) * len;
    const ey = sy0 + Math.cos(r) * len;
    const arm = new P().M(sx0, sy0).L(ex, ey).cs;
    out.push({ c: arm, stroke: line ?? skin.b, width: 15 });
    out.push({ c: arm, stroke: skin.B, width: 10 });
  }
  add(k, bodyM);

  // Effects.
  k = out.length;
  for (const e of pose.extras) extra(out, e, t);
  add(k, chain(facing === "left" ? scaleAt(-1, 1, CX, 0) : I, move(pose.dx, pose.allY)));
  return out;
}
