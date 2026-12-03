/**
 * Tiny vector toolkit for the smooth mascot. Every shape is a list of bezier contours stored the
 * way Lottie stores them (vertex, in tangent, out tangent), so one frame can be written out as
 * SVG or as Lottie without any conversion.
 */

export type Pt = [number, number];

export interface Contour {
  v: Pt[];
  /** In tangents, relative to each vertex. */
  i: Pt[];
  /** Out tangents, relative to each vertex. */
  o: Pt[];
  closed: boolean;
}

export interface Shape {
  c: Contour[];
  fill?: string;
  stroke?: string;
  width?: number;
  opacity?: number;
}

/** A 2D affine matrix [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
export type Mat = [number, number, number, number, number, number];

export const I: Mat = [1, 0, 0, 1, 0, 0];
export const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const move = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export const scaleAt = (sx: number, sy: number, cx: number, cy: number): Mat => [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
export const rotateAt = (deg: number, cx: number, cy: number): Mat => {
  const r = (deg * Math.PI) / 180;
  const cs = Math.cos(r);
  const sn = Math.sin(r);
  return [cs, sn, -sn, cs, cx - cs * cx + sn * cy, cy - sn * cx - cs * cy];
};
/** Apply several matrices, the first one outermost. */
export const chain = (...ms: Mat[]): Mat => ms.reduce(mul, I);

const apply = (m: Mat, [x, y]: Pt): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const applyVec = (m: Mat, [x, y]: Pt): Pt => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];

export function transform(cs: Contour[], m: Mat): Contour[] {
  return cs.map((c) => ({ v: c.v.map((p) => apply(m, p)), i: c.i.map((p) => applyVec(m, p)), o: c.o.map((p) => applyVec(m, p)), closed: c.closed }));
}

/** Path builder with SVG-like commands: M, L, C, Q and Z. */
export class P {
  cs: Contour[] = [];
  private cur?: Contour;
  M(x: number, y: number) {
    this.cur = { v: [[x, y]], i: [[0, 0]], o: [[0, 0]], closed: false };
    this.cs.push(this.cur);
    return this;
  }
  L(x: number, y: number) {
    const c = this.cur!;
    c.v.push([x, y]);
    c.i.push([0, 0]);
    c.o.push([0, 0]);
    return this;
  }
  C(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
    const c = this.cur!;
    const [px, py] = c.v[c.v.length - 1]!;
    c.o[c.o.length - 1] = [x1 - px, y1 - py];
    c.v.push([x, y]);
    c.i.push([x2 - x, y2 - y]);
    c.o.push([0, 0]);
    return this;
  }
  Q(qx: number, qy: number, x: number, y: number) {
    const c = this.cur!;
    const [px, py] = c.v[c.v.length - 1]!;
    return this.C(px + ((qx - px) * 2) / 3, py + ((qy - py) * 2) / 3, x + ((qx - x) * 2) / 3, y + ((qy - y) * 2) / 3, x, y);
  }
  Z() {
    const c = this.cur!;
    const first = c.v[0]!;
    const last = c.v[c.v.length - 1]!;
    if (c.v.length > 1 && Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) {
      c.i[0] = c.i[c.i.length - 1]!;
      c.v.pop();
      c.i.pop();
      c.o.pop();
    }
    c.closed = true;
    return this;
  }
}

const K = 0.5523;

export function ellipse(cx: number, cy: number, rx: number, ry: number): Contour[] {
  return [
    {
      v: [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]],
      i: [[-rx * K, 0], [0, -ry * K], [rx * K, 0], [0, ry * K]],
      o: [[rx * K, 0], [0, ry * K], [-rx * K, 0], [0, -ry * K]],
      closed: true,
    },
  ];
}

export const circle = (cx: number, cy: number, r: number) => ellipse(cx, cy, r, r);

export function rrect(x: number, y: number, w: number, h: number, r: number): Contour[] {
  r = Math.min(r, w / 2, h / 2);
  const k = r * K;
  return new P()
    .M(x + r, y)
    .L(x + w - r, y)
    .C(x + w - r + k, y, x + w, y + r - k, x + w, y + r)
    .L(x + w, y + h - r)
    .C(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)
    .L(x + r, y + h)
    .C(x + r - k, y + h, x, y + h - r + k, x, y + h - r)
    .L(x, y + r)
    .C(x, y + r - k, x + r - k, y, x + r, y)
    .Z().cs;
}

/** A heart centred on (cx, cy), about `s` wide. */
export function heart(cx: number, cy: number, s: number): Contour[] {
  const u = s / 2;
  return new P()
    .M(cx, cy + u * 0.95)
    .C(cx - u * 0.6, cy + u * 0.45, cx - u * 1.05, cy + u * 0.05, cx - u, cy - u * 0.35)
    .C(cx - u * 0.95, cy - u * 0.95, cx - u * 0.15, cy - u * 1.05, cx, cy - u * 0.45)
    .C(cx + u * 0.15, cy - u * 1.05, cx + u * 0.95, cy - u * 0.95, cx + u, cy - u * 0.35)
    .C(cx + u * 1.05, cy + u * 0.05, cx + u * 0.6, cy + u * 0.45, cx, cy + u * 0.95)
    .Z().cs;
}

/** A four point sparkle. */
export function sparkle(cx: number, cy: number, r: number): Contour[] {
  const w = r * 0.22;
  return new P()
    .M(cx, cy - r)
    .Q(cx + w, cy - w, cx + r, cy)
    .Q(cx + w, cy + w, cx, cy + r)
    .Q(cx - w, cy + w, cx - r, cy)
    .Q(cx - w, cy - w, cx, cy - r)
    .Z().cs;
}

/** A five point star. */
export function star(cx: number, cy: number, r: number): Contour[] {
  const p = new P();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.48 : r;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (k === 0) p.M(x, y);
    else p.L(x, y);
  }
  return p.Z().cs;
}

/** A pointed leaf from (x, y), `len` long, turned by `deg` (0 points right). */
export function leaf(x: number, y: number, len: number, wide: number, deg: number): Contour[] {
  const c = new P().M(0, 0).C(len * 0.3, -wide, len * 0.75, -wide, len, 0).C(len * 0.75, wide, len * 0.3, wide, 0, 0).Z().cs;
  return transform(c, chain(move(x, y), rotateAt(deg, 0, 0)));
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** SVG path data for contours. */
export function toD(cs: Contour[]): string {
  return cs
    .map((c) => {
      const n = c.v.length;
      const seg = (a: number, b: number) => {
        const [ax, ay] = c.v[a]!;
        const [bx, by] = c.v[b]!;
        return `C${r2(ax + c.o[a]![0])} ${r2(ay + c.o[a]![1])} ${r2(bx + c.i[b]![0])} ${r2(by + c.i[b]![1])} ${r2(bx)} ${r2(by)}`;
      };
      let d = `M${r2(c.v[0]![0])} ${r2(c.v[0]![1])}`;
      for (let k = 1; k < n; k++) d += seg(k - 1, k);
      if (c.closed) d += seg(n - 1, 0) + "Z";
      return d;
    })
    .join("");
}

export const lerp = (a: number, b: number, w: number) => a + (b - a) * w;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
