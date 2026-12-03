import { describe, expect, it } from "vitest";
import { ALT_LOOK, DEFAULT_LOOK } from "./looks";
import { ACORN_ACTIONS } from "./poses";
import { loopFrames, loopLength, renderFrame } from "./render";
import { animatedGif, animatedSvg, framesZip, frameSvg, lottie } from "./export";

const frames = loopFrames(DEFAULT_LOOK, "happy", "wave");

describe("render", () => {
  it("every move with the default mood loops within 24 seconds", () => {
    for (const a of ACORN_ACTIONS) expect(loopLength(DEFAULT_LOOK, "happy", a.id), a.id).toBeLessThan(240);
  });

  it("typing loops every 6 seconds", () => {
    expect(loopLength(DEFAULT_LOOK, "happy", "typing")).toBe(60);
  });

  it("facing left mirrors the frame", () => {
    const right = renderFrame(ALT_LOOK, "happy", "idle", 0);
    const left = renderFrame(ALT_LOOK, "happy", "idle", 0, { facing: "left" });
    const cells = (f: typeof right) => f.flatMap((c) => c.runs.flatMap(([x, y, w]) => Array.from({ length: w }, (_, i) => `${x + i},${y},${c.color}`)));
    const mirrored = cells(left).map((s) => {
      const [x, y, c] = s.split(",");
      return `${25 - Number(x)},${y},${c}`;
    });
    expect(new Set(mirrored)).toEqual(new Set(cells(right)));
  });
});

describe("export", () => {
  it("still SVG is a sized, crisp vector", () => {
    const svg = frameSvg(frames[0]!, 16);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="416" height="352" viewBox="0 0 26 22" shape-rendering="crispEdges">/);
    expect(svg).toContain("<path fill=\"#");
  });

  it("animated SVG shows exactly one frame at each moment", () => {
    const svg = animatedSvg(frames);
    const lists = [...svg.matchAll(/values="([^"]+)"/g)].map((m) => m[1]!.split(";"));
    for (let i = 0; i < frames.length; i++) expect(lists.filter((l) => l[i] === "visible").length).toBe(1);
  });

  it("GIF has a header, a loop block and one image per frame", async () => {
    const bytes = new Uint8Array(await animatedGif(frames, 10, 2).arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
    expect(bytes[6]! | (bytes[7]! << 8)).toBe(52);
    expect(bytes.at(-1)).toBe(0x3b);
    let controls = 0;
    for (let i = 0; i < bytes.length - 1; i++) if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 4) controls++;
    expect(controls).toBeGreaterThanOrEqual(frames.length);
  });

  it("Lottie covers every frame with no gaps or overlaps", () => {
    const json = lottie(frames, "wave", 10, 8);
    expect(json).toMatchObject({ fr: 10, ip: 0, op: frames.length, w: 208, h: 176 });
    let at = 0;
    for (const layer of json.layers) {
      expect(layer.ip).toBe(at);
      expect(layer.ty).toBe(4);
      at = layer.op;
      for (const g of layer.shapes) expect(g.it.at(-1)!.ty).toBe("tr");
    }
    expect(at).toBe(frames.length);
  });

  it("frame zip has one SVG per frame", async () => {
    const bytes = new Uint8Array(await framesZip(frames, "wave").arrayBuffer());
    let entries = 0;
    for (let i = 0; i < bytes.length - 3; i++) if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 3 && bytes[i + 3] === 4) entries++;
    expect(entries).toBe(frames.length);
  });
});
