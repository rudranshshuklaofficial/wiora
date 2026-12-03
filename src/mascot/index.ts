/** Everything you need to use the mascot. See README.md for the full guide. */
export { Acorn, type AcornProps } from "./Acorn";
export { ACORN_ACTIONS, ACORN_MOODS, pose, type AcornAction, type AcornMood, type Pose } from "./poses";
export {
  ALT_LOOK,
  ALT_SKIN_IDS,
  DEFAULT_LOOK,
  LOOK_COUNT,
  PATTERN_IDS,
  PATTERNS,
  SHAPE_IDS,
  SHAPES,
  SKIN_IDS,
  SKINS,
  TOP_IDS,
  TOPS,
  buildBody,
  colorOf,
  lookId,
  looksWith,
  parseLookId,
  randomLooks,
  type AcornLook,
  type PatternId,
  type ShapeId,
  type Skin,
  type SkinId,
  type TopId,
} from "./looks";
export { CANVAS, FX, type Color, type Px } from "./pixels";
export { framePixels, loopFrames, loopLength, renderFrame, runsPath, type Frame, type FrameOptions, type LoopOptions } from "./render";
export { animatedGif, animatedSvg, download, framePng, framesZip, frameSvg, lottie, spriteSheetPng, zip } from "./export";
// The smooth (vector) mascot, for mobile apps. Same looks, moods and moves.
export { SmoothAcorn, type SmoothAcornProps } from "./smooth/SmoothAcorn";
export { smoothPose, blendPose, loopSeconds, ease, type SPose, type SEye, type SMouth, type SExtra } from "./smooth/motion";
export { drawSmooth, shapeSvg, SMOOTH_CANVAS } from "./smooth/draw";
export { smoothFrame, smoothLoop, smoothSvg, smoothAnimatedSvg, smoothFramesZip, smoothPng, smoothSpriteSheet, smoothLottie, type SmoothFrame } from "./smooth/export";
