import { CANVAS } from "./pixels";
import { frameKey, runsPath, type Frame } from "./render";

/**
 * Turn frames into files. Everything here is plain TypeScript with no extra packages.
 * SVG and Lottie are vector, so they stay sharp at any size. PNG and GIF are drawn
 * at a whole-number scale with no smoothing, so every pixel stays square.
 */

const W = CANVAS.w;
const H = CANVAS.h;

// ---------- SVG ----------

/** One still frame as a vector SVG. `scale` only sets the default width and height. */
export function frameSvg(frame: Frame, scale = 16): string {
  const paths = frame.map((c) => `<path fill="${c.color}" d="${runsPath(c.runs)}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${paths}</svg>\n`;
}

/**
 * The whole loop as one animated SVG. Each different frame is a group that is shown
 * only at its moments, using SVG's own animation, so it plays in browsers, <img> tags and apps
 * that show SVG. Figma imports the first frame only, so use the frame zip or Lottie there.
 */
export function animatedSvg(frames: Frame[], fps = 10, scale = 16): string {
  const n = frames.length;
  const keys = frames.map(frameKey);
  const unique = [...new Set(keys)];
  const dur = `${(n / fps).toFixed(3)}s`;
  const keyTimes = frames.map((_, i) => (i / n).toFixed(5)).join(";");
  const groups = unique
    .map((key) => {
      const frame = frames[keys.indexOf(key)]!;
      const values = keys.map((k) => (k === key ? "visible" : "hidden")).join(";");
      const paths = frame.map((c) => `<path fill="${c.color}" d="${runsPath(c.runs)}"/>`).join("");
      const first = keys[0] === key ? "visible" : "hidden";
      return `<g visibility="${first}"><animate attributeName="visibility" values="${values}" keyTimes="${keyTimes}" dur="${dur}" calcMode="discrete" repeatCount="indefinite"/>${paths}</g>`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n${groups}\n</svg>\n`;
}

// ---------- Pixels ----------

const hexRgb = (hex: string): [number, number, number] => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

/** Draw a frame into a canvas context at (ox, oy), each mascot pixel `scale` screen pixels wide. */
function paint(ctx: CanvasRenderingContext2D, frame: Frame, scale: number, ox = 0, oy = 0) {
  for (const { color, runs } of frame) {
    ctx.fillStyle = color;
    for (const [x, y, w] of runs) ctx.fillRect(ox + x * scale, oy + y * scale, w * scale, scale);
  }
}

const canvasBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Could not make the PNG"))), "image/png"));

/** One still frame as a transparent PNG. */
export function framePng(frame: Frame, scale = 32): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  paint(canvas.getContext("2d")!, frame, scale);
  return canvasBlob(canvas);
}

/** Every frame side by side in one transparent PNG. Frame i starts at x = i * 26 * scale. */
export function spriteSheetPng(frames: Frame[], scale = 8): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W * scale * frames.length;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  frames.forEach((f, i) => paint(ctx, f, scale, i * W * scale));
  return canvasBlob(canvas);
}

// ---------- GIF ----------

/** LZW for GIF image data. Dictionary keys are prefix code * 256 + next index. */
function lzw(indices: Uint8Array, minCode: number): number[] {
  const out: number[] = [];
  let bitBuf = 0;
  let bitLen = 0;
  const clear = 1 << minCode;
  const end = clear + 1;
  let size = minCode + 1;
  let dict = new Map<number, number>();
  let next = end + 1;
  const emit = (code: number) => {
    bitBuf |= code << bitLen;
    bitLen += size;
    while (bitLen >= 8) {
      out.push(bitBuf & 255);
      bitBuf >>>= 8;
      bitLen -= 8;
    }
  };
  emit(clear);
  let cur = indices[0]!;
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]!;
    const key = cur * 256 + k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      cur = hit;
      continue;
    }
    emit(cur);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > 1 << size && size < 12) size++;
    } else {
      emit(clear);
      dict = new Map();
      next = end + 1;
      size = minCode + 1;
    }
    cur = k;
  }
  emit(cur);
  emit(end);
  if (bitLen > 0) out.push(bitBuf & 255);
  return out;
}

/**
 * The loop as an animated GIF with a transparent background. GIF only has on or off
 * transparency, which suits pixel art exactly. Plays in Figma, Slack, docs and most apps.
 */
export function animatedGif(frames: Frame[], fps = 10, scale = 8): Blob {
  const colors = [...new Set(frames.flatMap((f) => f.map((c) => c.color)))];
  // Index 0 is transparent. The table size must be a power of two, at least 4.
  let bits = 2;
  while (1 << bits < colors.length + 1) bits++;
  const table = new Uint8Array((1 << bits) * 3);
  colors.forEach((c, i) => table.set(hexRgb(c), (i + 1) * 3));
  const index = new Map(colors.map((c, i) => [c, i + 1]));
  const w = W * scale;
  const h = H * scale;
  const delay = Math.round(100 / fps);

  const bytes: number[] = [];
  const u16 = (v: number) => bytes.push(v & 255, (v >> 8) & 255);
  const str = (s: string) => bytes.push(...[...s].map((ch) => ch.charCodeAt(0)));
  str("GIF89a");
  u16(w);
  u16(h);
  bytes.push(0x80 | ((bits - 1) << 4) | (bits - 1), 0, 0);
  bytes.push(...table);
  // Loop forever.
  bytes.push(0x21, 0xff, 11);
  str("NETSCAPE2.0");
  bytes.push(3, 1, 0, 0, 0);

  for (const frame of frames) {
    const px = new Uint8Array(w * h);
    for (const { color, runs } of frame) {
      const ci = index.get(color)!;
      for (const [x, y, rw] of runs) {
        for (let yy = y * scale; yy < (y + 1) * scale; yy++) px.fill(ci, yy * w + x * scale, yy * w + (x + rw) * scale);
      }
    }
    // Clear to transparent before the next frame, so old pixels never show through.
    bytes.push(0x21, 0xf9, 4, (2 << 2) | 1);
    u16(delay);
    bytes.push(0, 0);
    bytes.push(0x2c);
    u16(0);
    u16(0);
    u16(w);
    u16(h);
    bytes.push(0);
    bytes.push(bits);
    const data = lzw(px, bits);
    for (let i = 0; i < data.length; i += 255) {
      const chunk = data.slice(i, i + 255);
      bytes.push(chunk.length, ...chunk);
    }
    bytes.push(0);
  }
  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

// ---------- Lottie ----------

const still = <T,>(k: T) => ({ a: 0, k });

/**
 * The loop as Lottie JSON, the usual format for animation in apps (lottie-web, lottie-ios,
 * lottie-android, React Native) and in Figma through a Lottie plugin. It is vector, so it scales.
 * Each run of the same frame is one layer that is on for those frames only.
 */
export function lottie(frames: Frame[], name: string, fps = 10, scale = 8) {
  const keys = frames.map(frameKey);
  const spans: { start: number; end: number; frame: Frame }[] = [];
  keys.forEach((k, i) => {
    const last = spans[spans.length - 1];
    if (last && keys[last.start] === k) last.end = i + 1;
    else spans.push({ start: i, end: i + 1, frame: frames[i]! });
  });
  const rect = ([x, y, w]: [number, number, number]) => ({
    ty: "sh",
    ks: still({
      c: true,
      v: [[x, y], [x + w, y], [x + w, y + 1], [x, y + 1]],
      i: [[0, 0], [0, 0], [0, 0], [0, 0]],
      o: [[0, 0], [0, 0], [0, 0], [0, 0]],
    }),
  });
  const layers = spans.map((s, i) => ({
    ddd: 0,
    ind: i + 1,
    ty: 4,
    nm: `Frames ${s.start}-${s.end - 1}`,
    sr: 1,
    ks: {
      o: still(100),
      r: still(0),
      p: still([0, 0, 0]),
      a: still([0, 0, 0]),
      s: still([scale * 100, scale * 100, 100]),
    },
    ao: 0,
    shapes: s.frame.map(({ color, runs }) => {
      const [r, g, b] = hexRgb(color);
      return {
        ty: "gr",
        nm: color,
        it: [
          ...runs.map(rect),
          { ty: "fl", c: still([r / 255, g / 255, b / 255, 1]), o: still(100), r: 1 },
          { ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), sk: still(0), sa: still(0) },
        ],
      };
    }),
    ip: s.start,
    op: s.end,
    st: 0,
    bm: 0,
  }));
  return { v: "5.7.4", fr: fps, ip: 0, op: frames.length, w: W * scale, h: H * scale, nm: name, ddd: 0, assets: [], layers };
}

// ---------- Zip ----------

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (data: Uint8Array) => {
  let c = 0xffffffff;
  for (const b of data) c = CRC[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** A plain zip (no compression) of text files. */
export function zip(files: { name: string; text: string }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, data.length, true);
    cd.setUint32(24, data.length, true);
    cd.setUint16(28, name.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0);
  const endRec = new DataView(new ArrayBuffer(22));
  endRec.setUint32(0, 0x06054b50, true);
  endRec.setUint16(8, files.length, true);
  endRec.setUint16(10, files.length, true);
  endRec.setUint32(12, size, true);
  endRec.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(endRec.buffer)] as BlobPart[], { type: "application/zip" });
}

/** Every frame as its own SVG, numbered, in one zip. Drop them into Figma for Smart Animate. */
export function framesZip(frames: Frame[], base: string, scale = 16): Blob {
  const pad = String(frames.length - 1).length;
  return zip(frames.map((f, i) => ({ name: `${base}/${base}_${String(i).padStart(pad, "0")}.svg`, text: frameSvg(f, scale) })));
}

// ---------- Saving ----------

/** Save a file in the browser. */
export function download(data: Blob | string, filename: string, type = "image/svg+xml") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
