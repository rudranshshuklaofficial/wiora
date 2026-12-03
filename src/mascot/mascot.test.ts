import { describe, expect, it } from "vitest";
import {
  ALT_SKIN_IDS,
  buildBody,
  lookId,
  outline,
  parseLookId,
  randomLooks,
  SHAPE_IDS,
  SKINS,
  TOP_IDS,
  type AcornLook,
} from "./looks";
import { CANVAS, SX, SY } from "./pixels";
import { ACORN_ACTIONS, ACORN_MOODS, pose } from "./poses";

describe("looks", () => {
  it("every shape and topper fits on the canvas, outline included", () => {
    // Skins and patterns only recolour pixels, so shape x topper covers every position.
    const off: string[] = [];
    for (const shape of SHAPE_IDS) {
      for (const top of TOP_IDS) {
        const look: AcornLook = { shape, top, skin: "ink", pattern: "none" };
        const body = buildBody(look);
        for (const [x, y] of [...body, ...outline(body)]) {
          if (x + SX < 0 || x + SX >= CANVAS.w || y + SY < 0 || y + SY >= CANVAS.h) off.push(`${lookId(look)} ${x},${y}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it("every skin sets every character colour", () => {
    for (const skin of Object.values(SKINS)) {
      for (const key of ["C", "c", "s", "B", "b", "k", "h", "p", "E", "W", "m", "o"] as const) {
        expect(skin[key]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it("look ids round trip and bad ids are refused", () => {
    const look: AcornLook = { shape: "drop", top: "bunny", skin: "lilac", pattern: "spots" };
    expect(parseLookId(lookId(look))).toEqual(look);
    expect(parseLookId("round.nope.ink.none")).toBeNull();
  });

  it("random looks are the same for the same seed", () => {
    expect(randomLooks(7, 20)).toEqual(randomLooks(7, 20));
    expect(randomLooks(7, 20, ALT_SKIN_IDS).every((l) => ALT_SKIN_IDS.includes(l.skin))).toBe(true);
  });
});

describe("poses", () => {
  it("every mood and move gives a pose for a full minute of frames", () => {
    for (const { id: mood } of ACORN_MOODS) {
      for (const { id: action } of ACORN_ACTIONS) {
        for (let t = 0; t < 600; t += 7) {
          const p = pose(mood, action, t, false, 0);
          expect(p.eyeL && p.eyeR && p.mouth && p.feet && p.arms).toBeTruthy();
        }
      }
    }
  });
});
