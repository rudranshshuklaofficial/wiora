import { describe, expect, it } from "vitest";
import { ALT_SKIN_IDS, PATTERN_IDS, SHAPE_IDS, SKIN_IDS, TOP_IDS, type AcornLook } from "../looks";
import { ACORN_ACTIONS, ACORN_MOODS } from "../poses";
import { drawSmooth, shapeSvg } from "./draw";
import { smoothFrame, smoothLoop, smoothLottie, smoothSvg } from "./export";
import { loopSeconds, smoothPose } from "./motion";

const finite = (frame: ReturnType<typeof smoothFrame>) =>
  frame.every((s) => s.c.every((c) => [...c.v, ...c.i, ...c.o].every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))));

describe("smooth mascot", () => {
  it("draws every shape, topper, colour set and pattern with no broken numbers", () => {
    for (const shape of SHAPE_IDS)
      for (const top of TOP_IDS)
        for (const skin of [...SKIN_IDS, ...ALT_SKIN_IDS].slice(0, 3))
          for (const pattern of PATTERN_IDS) {
            const look: AcornLook = { shape, top, skin, pattern };
            expect(finite(smoothFrame(look, "happy", "idle", 0.3)), `${shape}.${top}.${skin}.${pattern}`).toBe(true);
          }
    for (const skin of [...SKIN_IDS, ...ALT_SKIN_IDS]) expect(finite(smoothFrame({ shape: "round", top: "acorn", skin, pattern: "none" }, "happy", "idle", 0))).toBe(true);
  });

  it("every mood and move gives a pose and a drawable frame", () => {
    const look: AcornLook = { shape: "round", top: "acorn", skin: "ink", pattern: "none" };
    for (const m of ACORN_MOODS)
      for (const a of ACORN_ACTIONS)
        for (const t of [0, 0.37, 1.9, 3.3]) {
          const frame = drawSmooth(look, smoothPose(m.id, a.id, t), { t });
          expect(frame.length, `${m.id}/${a.id}`).toBeGreaterThan(5);
          expect(finite(frame), `${m.id}/${a.id}@${t}`).toBe(true);
        }
  });

  it("loops are whole cycles of at least 4 seconds, and the end meets the start", () => {
    const look: AcornLook = { shape: "round", top: "none", skin: "ink", pattern: "none" };
    for (const a of ACORN_ACTIONS) {
      const L = loopSeconds(a.id);
      expect(L).toBeGreaterThanOrEqual(4 - 1e-9);
      const start = smoothSvg(smoothFrame(look, "happy", a.id, 0));
      const end = smoothSvg(smoothFrame(look, "happy", a.id, L));
      expect(end, a.id).toBe(start);
    }
  });

  it("SVG strokes sit under fills", () => {
    expect(shapeSvg({ c: [], fill: "#fff", stroke: "#000", width: 6 })).toContain('paint-order="stroke"');
  });

  it("Lottie has one layer per frame, top layer first, and every group ends with a transform", () => {
    const frames = smoothLoop({ shape: "round", top: "acorn", skin: "classic", pattern: "none" }, "happy", "wave", { fps: 15 });
    const json = smoothLottie(frames, "wave", 15, 520);
    expect(json).toMatchObject({ fr: 15, ip: 0, op: frames.length, w: 520, h: 440 });
    expect(json.layers.length).toBe(frames.length);
    expect(json.layers[0]!.ip).toBe(frames.length - 1);
    for (const layer of json.layers) for (const g of layer.shapes) expect(g.it.at(-1)!.ty).toBe("tr");
  });
});
