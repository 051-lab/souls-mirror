// Tests for the Day 1 video inventory applied to bloodborne.js.
// Run: node research/lab/test-reference.mjs
import { buildDefaults } from "../../src/engine.js";
import config, { applyReference } from "../../src/games/bloodborne.js";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
  if (!ok) failures++;
};

// The game module only exports `config` via `export default`? It exports consts;
// import the module namespace instead. Fallback: read config from default export.
const cfg = config.default ?? config;

const { values, notes } = buildDefaults(cfg);
applyReference(values, notes); // same call infer() makes after applySharedInference

// Reference values observed on the recorded Day 1 character
check("Skin Color Layer 2 reference", values["Skin Color Layer 2"], 158);
check("Skin Color Layer 3 reference (not 178)", values["Skin Color Layer 3"], 158);
check("Laugh Lines reference", values["Laugh Lines"], 98);
check("Eye Slant reference 127", values["Eye Slant"], 127);
check("Jaw Protrusion reference", values["Jaw Protrusion"], 107);
check("Lipstick 1 reference", values["Lipstick 1"], 108);
check("Tattoo Expansion reference", values["Tattoo Expansion"], 40);
check("reference note", notes["Skin Color Layer 3"], "reference");
check("untouched row stays neutral", notes["Nose Size"], "neutral");

// choiceNotes replace the bare "manual" note
check("Similar Face note", notes["Similar Face"], cfg.choiceNotes["Similar Face"]);
check("Base Skin Color note mentions 40", cfg.choiceNotes["Base Skin Color"].includes("40"), true);

// Unverified app conventions are gone
check("Size of Pupils no longer Medium", values["Size of Pupils"], "Manual");
check("Right Pupil Size no longer Same", values["Right Pupil Size"], "Manual");

// Option catalog counts (triple-verified)
check("Face Preset count", cfg.choiceOptions["Face Preset"].count, 10);
check("Hair count", cfg.choiceOptions.Hair.count, 20);
check("Beard count", cfg.choiceOptions.Beard.count, 17);
check("Eyelashes count", cfg.choiceOptions.Eyelashes.count, 5);
check("Gender options", cfg.choiceOptions.Gender, ["Male", "Female"]);

// applyReference never overwrites photo-driven notes
notes["Eye Slant"] = "inferred";
values["Eye Slant"] = 200;
applyReference(values, notes);
check("photo-driven wins over reference", values["Eye Slant"], 200);
check("photo-driven note kept", notes["Eye Slant"], "inferred");

// Endpoint labels present for every numbered slider (RGB channels are
// unlabeled 0-255 amounts, not endpoint sliders)
const numericKeys = [];
cfg.sliderGroups.forEach((g) => g.sliders.forEach(([, key]) => {
  if (typeof values[key] === "number" && !/( Red| Green| Blue)$/.test(key)) numericKeys.push(key);
}));
const missing = numericKeys.filter((k) => !cfg.endpoints[k]);
check("endpoints cover all numeric rows", missing, []);
check("Nose Size direction preserved", cfg.endpoints["Nose Size"], ["Wide", "Narrow"]);

// Base skin catalog: 40 positional entries, all with Day 2 rendered samples
check("swatch count", cfg.baseSkinSwatches.length, 40);
check(
  "rendered sample count",
  cfg.baseSkinSwatches.filter((s) => s[3] !== null).length,
  40,
);

// Row count unchanged at 130
let rowCount = 0;
cfg.sliderGroups.forEach((g) => { rowCount += g.sliders.length; });
check("total rows", rowCount, 130);

if (failures) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log("All reference tests passed.");
