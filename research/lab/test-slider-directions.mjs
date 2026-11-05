// Direction-lock test: every mapped slider must move TOWARD the correct
// physical end of its in-game axis. Guards the 2026-11-04 fix for twelve
// sliders that were inverted ("bigger metric -> bigger value" applied
// blindly, ignoring which end of the axis "bigger value" means).
// Axis directions verified against Day 2 slider-bar screenshots.
// Run: node research/lab/test-slider-directions.mjs
import { applySharedInference } from "../../src/engine.js";

const base = {
  faceRatio: 1.36,
  eyeSpacing: 0.27,
  eyeSize: 0.045,
  eyeSlant: 0.004,
  noseWidthRatio: 0.3,
  noseLengthRatio: 0.25,
  noseTipHeight: 0.24,
  mouthWidthRatio: 0.42,
  lipThickness: 0.038,
  mouthPosition: 0.68,
  chinHeight: 0.1,
  jawWidthRatio: 0.69,
  cheekWidthRatio: 0.83,
  browHeight: -0.05,
  noseJog: 0,
  smile: 0.05,
  frown: 0.02,
};

// [slider, metric, lowExtreme, highExtreme, sideAtHigh]
// sideAtHigh: "min" means a large metric must produce a value toward the
// axis minimum (left end); "max" toward the axis maximum (right end).
// Axis ends (from Day 2 screenshots):
//   [Wide|Narrow] x6+2 spacings, [Low|High] tip, [Down|Up] nose pos,
//   [Long|Short] chin length, [Thick|Thin] cheek thickness.
const cases = [
  ["Nose Size", "noseWidthRatio", 0.23, 0.38, "min"], // wide nose -> Wide end
  ["Eye Spacing", "eyeSpacing", 0.2, 0.34, "min"],
  ["Mouth Width", "mouthWidthRatio", 0.32, 0.52, "min"],
  ["Jaw Width", "jawWidthRatio", 0.55, 0.86, "min"],
  ["Chin Width", "jawWidthRatio", 0.55, 0.86, "min"],
  ["Nostril Width", "noseWidthRatio", 0.23, 0.38, "min"],
  ["Vertical Facial Spacing", "mouthPosition", 0.61, 0.76, "min"],
  ["Horizontal Facial Spacing", "eyeSpacing", 0.2, 0.34, "min"],
  ["Nose Tip Height", "noseTipHeight", 0.17, 0.34, "min"], // y-down: lower tip -> Low end
  ["Nose Position", "noseTipHeight", 0.17, 0.34, "min"], // lower nose -> Down end
  ["Chin Length", "chinHeight", 0.05, 0.17, "min"], // longer chin -> Long end
  ["Cheek Thickness", "faceRatio", 1.18, 1.55, "max"], // longer face -> Thin end
  // Sanity: sliders that were already correct stay correct.
  ["Nose Bridge Width", "noseWidthRatio", 0.23, 0.38, "max"], // [Narrow|Wide]
  ["Mouth Position", "mouthPosition", 0.61, 0.76, "max"], // [Up|Down], y-down
  ["Jaw Contour", "faceRatio", 1.18, 1.55, "min"], // [Thin|Thick]
  ["Eye Size", "eyeSize", 0.025, 0.065, "max"], // [Small|Large]
];

let failures = 0;
for (const [slider, metric, lo, hi, sideAtHigh] of cases) {
  const values = {};
  const notes = {};
  values[slider] = 128;
  const mHi = { ...base, [metric]: hi };
  applySharedInference(values, notes, mHi);
  const vHi = values[slider];
  const mLo = { ...base, [metric]: lo };
  const values2 = { [slider]: 128 };
  applySharedInference(values2, {}, mLo);
  const vLo = values2[slider];
  const okHi = sideAtHigh === "min" ? vHi < 128 : vHi > 128;
  const okSpread = vHi !== vLo; // metric actually moves the slider
  const ok = okHi && okSpread;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${slider}: ${metric}=${hi} -> ${vHi} (want ${sideAtHigh} of 128), ${metric}=${lo} -> ${vLo}`,
  );
  if (!ok) failures++;
}

console.log(failures ? `\n${failures} FAILURES` : "\nAll direction checks passed.");
process.exit(failures ? 1 : 0);
