import {
  computeMetrics,
  calculateConfidence,
  confidenceChecks,
  buildDefaults,
  applySharedInference,
  rankSkinSwatches,
} from "../engine.js";

const sliderGroups = [
  {
    name: "Basic Setup",
    sliders: [
      ["Name", "Name"],
      ["Origin", "Origin"],
      ["Age", "Age"],
      ["Gender", "Gender"],
      ["Voice", "Voice"],
    ],
  },
  {
    name: "Face Presets",
    sliders: [
      ["Face Preset", "Face Preset"],
      ["Similar Face", "Similar Face"],
    ],
  },
  {
    name: "Scale Adjustment",
    sliders: [
      ["Head", "Head"],
      ["Chest", "Chest"],
      ["Abdomen", "Abdomen"],
      ["Arms", "Arms"],
      ["Legs", "Legs"],
    ],
  },
  {
    name: "Skin Color / Makeup",
    sliders: [["Base Skin Color", "Base Skin Color"]],
  },
  {
    name: "Skin Color",
    sliders: [
      ["Skin Tone", "Skin Tone"],
      ["Skin Color Layer 1", "Skin Color Layer 1"],
      ["Skin Color Layer 2", "Skin Color Layer 2"],
      ["Skin Color Layer 3", "Skin Color Layer 3"],
      ["Nose Bridge Color", "Nose Bridge Color"],
      ["Cheek Color", "Cheek Color"],
      ["Laugh Lines", "Laugh Lines"],
    ],
  },
  {
    name: "Features",
    sliders: [
      ["Apparent Age", "Apparent Age"],
      ["Facial Aesthetic", "Facial Aesthetic"],
      ["Form Emphasis", "Form Emphasis"],
    ],
  },
  {
    name: "Facial Balance",
    sliders: [
      ["Nose Size", "Nose Size"],
      ["Nose/Forehead Ratio", "Nose/Forehead Ratio"],
      ["Face Protrusion", "Face Protrusion"],
      ["Vertical Facial Spacing", "Vertical Facial Spacing"],
      ["Facial Feature Slant", "Facial Feature Slant"],
      ["Horizontal Facial Spacing", "Horizontal Facial Spacing"],
    ],
  },
  {
    name: "Forehead / Glabella",
    sliders: [
      ["Forehead Depth", "Forehead Depth"],
      ["Forehead Protrusion", "Forehead Protrusion"],
      ["Nose Bridge Height", "Nose Bridge Height"],
      ["Bridge Protrusion 1", "Bridge Protrusion 1"],
      ["Bridge Protrusion 2", "Bridge Protrusion 2"],
      ["Nose Bridge Width", "Nose Bridge Width"],
    ],
  },
  {
    name: "Brow Ridge",
    sliders: [
      ["Brow Ridge Height", "Brow Ridge Height"],
      ["Inner Brow Ridge", "Inner Brow Ridge"],
      ["Outer Brow Ridge", "Outer Brow Ridge"],
    ],
  },
  {
    name: "Eyes",
    sliders: [
      ["Eye Position", "Eye Position"],
      ["Eye Size", "Eye Size"],
      ["Eye Slant", "Eye Slant"],
      ["Eye Spacing", "Eye Spacing"],
    ],
  },
  {
    name: "Nose Ridge",
    sliders: [
      ["Nose Ridge Depth", "Nose Ridge Depth"],
      ["Nose Ridge Length", "Nose Ridge Length"],
      ["Nose Position", "Nose Position"],
      ["Nose Tip Height", "Nose Tip Height"],
      ["Nose Protrusion", "Nose Protrusion"],
      ["Nose Height", "Nose Height"],
      ["Nose Slant", "Nose Slant"],
    ],
  },
  {
    name: "Nostrils",
    sliders: [
      ["Nostril Slant", "Nostril Slant"],
      ["Nostril Size", "Nostril Size"],
      ["Nostril Width", "Nostril Width"],
      ["Nasal Size", "Nasal Size"],
    ],
  },
  {
    name: "Cheeks",
    sliders: [
      ["Cheekbone Height", "Cheekbone Height"],
      ["Cheekbone Depth", "Cheekbone Depth"],
      ["Cheekbone Width", "Cheekbone Width"],
      ["Cheekbone Protrusion", "Cheekbone Protrusion"],
      ["Cheek Thickness", "Cheek Thickness"],
    ],
  },
  {
    name: "Lips",
    sliders: [
      ["Lip Shape", "Lip Shape"],
      ["Mouth Expression", "Mouth Expression"],
      ["Lip Fullness", "Lip Fullness"],
      ["Lip Size", "Lip Size"],
      ["Lip Protrusion", "Lip Protrusion"],
      ["Lip Thickness", "Lip Thickness"],
    ],
  },
  {
    name: "Mouth",
    sliders: [
      ["Mouth Protrusion", "Mouth Protrusion"],
      ["Mouth Slant", "Mouth Slant"],
      ["Occlusion", "Occlusion"],
      ["Mouth Position", "Mouth Position"],
      ["Mouth Width", "Mouth Width"],
      ["Mouth-Chin Distance", "Mouth-Chin Distance"],
    ],
  },
  {
    name: "Chin",
    sliders: [
      ["Chin Tip Position", "Chin Tip Position"],
      ["Chin Length", "Chin Length"],
      ["Chin Protrusion", "Chin Protrusion"],
      ["Chin Depth", "Chin Depth"],
      ["Chin Size", "Chin Size"],
      ["Chin Height", "Chin Height"],
      ["Chin Width", "Chin Width"],
    ],
  },
  {
    name: "Jaw",
    sliders: [
      ["Jaw Protrusion", "Jaw Protrusion"],
      ["Jaw Width", "Jaw Width"],
      ["Lower Jaw", "Lower Jaw"],
      ["Jaw Contour", "Jaw Contour"],
    ],
  },
  {
    name: "Eye Area",
    sliders: [
      ["Tone Around Eyes", "Tone Around Eyes"],
      ["Eye Socket Brightness", "Eye Socket Brightness"],
      ["Eyelid Brightness", "Eyelid Brightness"],
      ["Eyelid Color", "Eyelid Color"],
      ["Eyeliner", "Eyeliner"],
      ["Eye Shadow", "Eye Shadow"],
    ],
  },
  {
    name: "Lipstick",
    sliders: [
      ["Lipstick 1", "Lipstick 1"],
      ["Lipstick 2", "Lipstick 2"],
    ],
  },
  {
    name: "Hair / Facial Hair",
    sliders: [
      ["Hair/Brow/Beard Color", "Hair/Brow/Beard Color"],
      ["Hair", "Hair"],
      ["Hair Color Red", "Hair Color Red"],
      ["Hair Color Green", "Hair Color Green"],
      ["Hair Color Blue", "Hair Color Blue"],
      ["Brow", "Brow"],
      ["Brow Color Red", "Brow Color Red"],
      ["Brow Color Green", "Brow Color Green"],
      ["Brow Color Blue", "Brow Color Blue"],
      ["Beard", "Beard"],
      ["Beard Color Red", "Beard Color Red"],
      ["Beard Color Green", "Beard Color Green"],
      ["Beard Color Blue", "Beard Color Blue"],
      ["Eyelashes", "Eyelashes"],
      ["Eyelash Color Red", "Eyelash Color Red"],
      ["Eyelash Color Green", "Eyelash Color Green"],
      ["Eyelash Color Blue", "Eyelash Color Blue"],
    ],
  },
  {
    name: "Pupils",
    sliders: [
      ["Size of Pupils", "Size of Pupils"],
      ["Pupil Color Red", "Pupil Color Red"],
      ["Pupil Color Green", "Pupil Color Green"],
      ["Pupil Color Blue", "Pupil Color Blue"],
      ["Right Pupil Size", "Right Pupil Size"],
      ["Right Pupil Color Red", "Right Pupil Color Red"],
      ["Right Pupil Color Green", "Right Pupil Color Green"],
      ["Right Pupil Color Blue", "Right Pupil Color Blue"],
      ["Left Pupil Size", "Left Pupil Size"],
      ["Left Pupil Color Red", "Left Pupil Color Red"],
      ["Left Pupil Color Green", "Left Pupil Color Green"],
      ["Left Pupil Color Blue", "Left Pupil Color Blue"],
    ],
  },
  {
    name: "Tattoo / Mark / Glasses",
    sliders: [
      ["Tattoo / Mark", "Tattoo / Mark"],
      ["Tattoo / Mark Color Red", "Tattoo / Mark Color Red"],
      ["Tattoo / Mark Color Green", "Tattoo / Mark Color Green"],
      ["Tattoo / Mark Color Blue", "Tattoo / Mark Color Blue"],
      ["Glasses", "Glasses"],
      ["Glasses Color Red", "Glasses Color Red"],
      ["Glasses Color Green", "Glasses Color Green"],
      ["Glasses Color Blue", "Glasses Color Blue"],
    ],
  },
  {
    name: "Tweak Tattoo / Mark",
    sliders: [
      ["Position Vertical", "Tattoo Position Vertical"],
      ["Position Horizontal", "Tattoo Position Horizontal"],
      ["Angle", "Tattoo Angle"],
      ["Expansion", "Tattoo Expansion"],
    ],
  },
];

// Keys rendered as labelled menu choices instead of 0-255 rows.
const choices = {
  Name: "Manual",
  Origin: "Manual",
  Age: "Young",
  Gender: "Manual",
  Voice: "Manual",
  "Face Preset": "Manual",
  "Similar Face": "Action",
  "Base Skin Color": "Manual",
  "Hair/Brow/Beard Color": "Manual",
  Hair: "Manual",
  Brow: "Manual",
  Beard: "Manual",
  Eyelashes: "Manual",
  "Size of Pupils": "Manual",
  "Right Pupil Size": "Manual",
  "Left Pupil Size": "Manual",
  "Tattoo / Mark": "None",
  Glasses: "None",
};

// Provenance notes for choice rows (shown under the label instead of "manual").
// "Medium"/"Same" pupil labels were app conventions — the video shows 3 unlabeled
// thumbnails per pupil-size selector, so those now read Manual.
const choiceNotes = {
  "Similar Face":
    "action — single press slightly randomizes the current face (Darius-observed, not footage-verified)",
  "Base Skin Color":
    "40-position swatch grid, no labels (BSC-001..040) — uploading a photo suggests the closest 3, you pick",
  "Hair/Brow/Beard Color":
    "shared RGB editor; linkage/override vs individual color editors unproven",
  "Face Preset": "10 options (3+3+3+1), no labels",
  Hair: "20 options, scrolling 3-col grid, final row 2",
  Brow: "11 options (3+3+3+2); 12th cell unconfirmed",
  Beard: "17 options, scrolling 3-col grid, final row 2",
  Eyelashes: "5 options (3+2)",
  "Size of Pupils": "3 unlabeled thumbnail positions",
  "Right Pupil Size": "3 unlabeled thumbnail positions",
  "Left Pupil Size": "3 unlabeled thumbnail positions",
  "Tattoo / Mark": "7 options (3+3+1), incl. no-mark",
  Glasses: "9 options (3x3), incl. no-glasses",
  Gender: "Male / Female",
  Age: "Young / Mature / Aged",
  Voice: "Young Voice / Mature Voice / Aged Voice",
  Build: "Standard, Slim, Very Slim, Burly, Very Burly, Burly Upper Body, Burly Lower Body, Small Head, Large Head",
};

// Option catalog for the manual-choice UI (ground-truthed from the Day 1 video).
// Counts only — thumbnails carry no labels; grid positions are the identifiers.
const choiceOptions = {
  Gender: ["Male", "Female"],
  Age: ["Young", "Mature", "Aged"],
  Voice: ["Young Voice", "Mature Voice", "Aged Voice"],
  Build: [
    "Standard", "Slim", "Very Slim", "Burly", "Very Burly",
    "Burly Upper Body", "Burly Lower Body", "Small Head", "Large Head",
  ],
  "Face Preset": { count: 10, layout: "3+3+3+1", labels: null },
  Hair: { count: 20, layout: "scrolling 3-col, final row 2", labels: null },
  Brow: { count: 11, layout: "3+3+3+2", labels: null },
  Beard: { count: 17, layout: "scrolling 3-col, final row 2", labels: null },
  Eyelashes: { count: 5, layout: "3+2", labels: null },
  "Tattoo / Mark": { count: 7, layout: "3+3+1", labels: null },
  Glasses: { count: 9, layout: "3x3", labels: null },
  "Size of Pupils": { count: 3, labels: null },
  "Right Pupil Size": { count: 3, labels: null },
  "Left Pupil Size": { count: 3, labels: null },
};

// Reference configuration: numeric values OBSERVED on the recorded Day 1
// character (bb-creator-day1.mp4). This is a documented reference state, NOT a
// verified default — no reset procedure has established true defaults.
// Applied only where the note is still "manual" or "neutral", so photo-driven
// inference (inferred / sampled / expression-sensitive) always wins.
const reference = {
  "Skin Tone": 128,
  "Skin Color Layer 1": 128,
  "Skin Color Layer 2": 158,
  "Skin Color Layer 3": 158,
  "Nose Bridge Color": 128,
  "Cheek Color": 128,
  "Laugh Lines": 98,
  "Apparent Age": 118,
  "Facial Aesthetic": 48,
  "Form Emphasis": 128,
  Head: 128,
  Chest: 128,
  Abdomen: 128,
  Arms: 128,
  Legs: 128,
  "Eye Size": 127,
  "Eye Slant": 127,
  "Eye Spacing": 127,
  "Jaw Protrusion": 107,
  "Jaw Width": 77,
  "Lower Jaw": 137,
  "Jaw Contour": 157,
  "Tone Around Eyes": 215,
  "Eye Socket Brightness": 128,
  "Eyelid Brightness": 118,
  "Eyelid Color": 138,
  Eyeliner: 148,
  "Eye Shadow": 158,
  "Lipstick 1": 108,
  "Lipstick 2": 138,
  "Pupil Color Red": 100,
  "Pupil Color Green": 110,
  "Pupil Color Blue": 90,
  "Tattoo / Mark Color Red": 20,
  "Tattoo / Mark Color Green": 20,
  "Tattoo / Mark Color Blue": 20,
  "Tattoo Position Vertical": 100,
  "Tattoo Position Horizontal": 180,
  "Tattoo Angle": 0,
  "Tattoo Expansion": 40,
};

const PHOTO_NOTES = new Set([
  "inferred",
  "weak inference",
  "sampled",
  "expression-sensitive",
]);

function applyReference(values, notes) {
  for (const [key, val] of Object.entries(reference)) {
    if (!(key in values)) continue;
    if (PHOTO_NOTES.has(notes[key])) continue;
    values[key] = val;
    notes[key] = "reference";
  }
}

// In-game endpoint labels for every numbered slider, transcribed from the
// Day 1 video. Directions are counterintuitive on several rows (e.g. Nose
// Size runs Wide->Narrow) — preserve them verbatim, never "correct" them.
const endpoints = {
  Head: ["Small", "Large"],
  Chest: ["Small", "Large"],
  Abdomen: ["Small", "Large"],
  Arms: ["Small", "Large"],
  Legs: ["Small", "Large"],
  "Skin Tone": ["Dark", "Light"],
  "Skin Color Layer 1": ["Orange", "Blue"],
  "Skin Color Layer 2": ["Purple", "Yellow"],
  "Skin Color Layer 3": ["Red", "Green"],
  "Nose Bridge Color": ["Pale", "Red"],
  "Cheek Color": ["White", "Red"],
  "Laugh Lines": ["Light", "Dark"],
  "Apparent Age": ["Young", "Aged"],
  "Facial Aesthetic": ["Masculine", "Feminine"],
  "Form Emphasis": ["Weak", "Strong"],
  "Nose Size": ["Wide", "Narrow"],
  "Nose/Forehead Ratio": ["Nose", "Forehead"],
  "Face Protrusion": ["Concave", "Convex"],
  "Vertical Facial Spacing": ["Wide", "Narrow"],
  "Facial Feature Slant": ["Up", "Down"],
  "Horizontal Facial Spacing": ["Wide", "Narrow"],
  "Forehead Depth": ["Slight", "Deep"],
  "Forehead Protrusion": ["Convex", "Concave"],
  "Nose Bridge Height": ["Low", "High"],
  "Bridge Protrusion 1": ["Concave", "Convex"],
  "Bridge Protrusion 2": ["Concave", "Convex"],
  "Nose Bridge Width": ["Narrow", "Wide"],
  "Brow Ridge Height": ["High", "Low"],
  "Inner Brow Ridge": ["Low", "High"],
  "Outer Brow Ridge": ["High", "Low"],
  "Eye Position": ["Down", "Up"],
  "Eye Size": ["Small", "Large"],
  "Eye Slant": ["In", "Out"],
  "Eye Spacing": ["Wide", "Narrow"],
  "Nose Ridge Depth": ["Short", "Long"],
  "Nose Ridge Length": ["Short", "Long"],
  "Nose Position": ["Down", "Up"],
  "Nose Tip Height": ["Low", "High"],
  "Nose Protrusion": ["Concave", "Convex"],
  "Nose Height": ["Low", "High"],
  "Nose Slant": ["Down", "Up"],
  "Nostril Slant": ["Down", "Up"],
  "Nostril Size": ["Small", "Large"],
  "Nostril Width": ["Wide", "Narrow"],
  "Nasal Size": ["Small", "Large"],
  "Cheekbone Height": ["Low", "High"],
  "Cheekbone Depth": ["Low", "High"],
  "Cheekbone Width": ["Low", "High"],
  "Cheekbone Protrusion": ["Concave", "Convex"],
  "Cheek Thickness": ["Thick", "Thin"],
  "Lip Shape": ["Open", "Purse"],
  "Mouth Expression": ["Happy", "Sad"],
  "Lip Fullness": ["Small", "Large"],
  "Lip Size": ["Large", "Small"],
  "Lip Protrusion": ["Convex", "Concave"],
  "Lip Thickness": ["Thin", "Thick"],
  "Mouth Protrusion": ["Convex", "Concave"],
  "Mouth Slant": ["Up", "Down"],
  Occlusion: ["Down", "Up"],
  "Mouth Position": ["Up", "Down"],
  "Mouth Width": ["Wide", "Narrow"],
  "Mouth-Chin Distance": ["Short", "Long"],
  "Chin Tip Position": ["Front", "Back"],
  "Chin Length": ["Long", "Short"],
  "Chin Protrusion": ["Small", "Large"],
  "Chin Depth": ["Slight", "Deep"],
  "Chin Size": ["Small", "Large"],
  "Chin Height": ["Low", "High"],
  "Chin Width": ["Wide", "Narrow"],
  "Jaw Protrusion": ["Small", "Large"],
  "Jaw Width": ["Wide", "Narrow"],
  "Lower Jaw": ["High", "Low"],
  "Jaw Contour": ["Thin", "Thick"],
  "Tone Around Eyes": ["Dark", "Light"],
  "Eye Socket Brightness": ["Dark", "Light"],
  "Eyelid Brightness": ["Light", "Dark"],
  "Eyelid Color": ["Pale", "Red"],
  Eyeliner: ["Light", "Dark"],
  "Eye Shadow": ["Light", "Dark"],
  "Lipstick 1": ["Dark Red", "Powder Blue"],
  "Lipstick 2": ["Dark Blue", "Bright Red"],
  "Tattoo Position Vertical": ["Up", "Down"],
  "Tattoo Position Horizontal": ["Left", "Right"],
  "Tattoo Angle": ["Rotate Left", "Rotate Right"],
  "Tattoo Expansion": ["Small", "Large"],
};

// Base Skin Color catalog — 40 swatches, 5 cols x 8 rows, no in-game labels;
// IDs are positional (BSC-001..040), NOT official names or save encodings.
// Format per entry: [swatchR, swatchG, swatchB, renderedR, renderedG, renderedB].
// Swatch RGB measured from the Day 1 grid (bb-creator-day1.mp4, SHA-256 9799c377...).
// Rendered RGB measured from the Day 2 master run (2026-11-04): settled 2-3s
// mid-hold 520x520 face crops, 5-point median sampling. Internally consistent
// (same character across all 40) — valid for RANKING. Absolute colorimetry
// is NOT established: the character's Skin Color modifier values
// (Tone/Layer 1-3/Nose Bridge/Cheek) were not recorded, and the creator
// lighting is blue-dim with video compression on top. Treat values as
// relative, not absolute. (Day 1's 22 transient samples agreed within
// +4/+9/+10 mean offset.)
const baseSkinSwatches = [
  [135, 120, 112, 205, 177, 156], // BSC-001 (row 1, col 1)
  [140, 125, 115, 187, 164, 153], // BSC-002 (row 1, col 2)
  [144, 129, 121, 210, 186, 168], // BSC-003 (row 1, col 3)
  [150, 135, 127, 196, 178, 171], // BSC-004 (row 1, col 4)
  [154, 139, 130, 203, 187, 182], // BSC-005 (row 1, col 5)
  [85, 83, 79, 109, 82, 71], // BSC-006 (row 2, col 1)
  [97, 87, 81, 139, 99, 79], // BSC-007 (row 2, col 2)
  [106, 96, 87, 134, 98, 77], // BSC-008 (row 2, col 3)
  [113, 100, 92, 164, 116, 84], // BSC-009 (row 2, col 4)
  [116, 106, 97, 153, 121, 102], // BSC-010 (row 2, col 5)
  [120, 110, 95, 162, 134, 104], // BSC-011 (row 3, col 1)
  [127, 114, 102, 190, 156, 116], // BSC-012 (row 3, col 2)
  [135, 120, 108, 182, 154, 128], // BSC-013 (row 3, col 3)
  [140, 125, 113, 188, 164, 142], // BSC-014 (row 3, col 4)
  [144, 129, 117, 194, 172, 154], // BSC-015 (row 3, col 5)
  [124, 104, 91, 162, 115, 78], // BSC-016 (row 4, col 1)
  [133, 113, 100, 179, 140, 111], // BSC-017 (row 4, col 2)
  [142, 122, 109, 190, 161, 138], // BSC-018 (row 4, col 3)
  [152, 132, 119, 217, 188, 164], // BSC-019 (row 4, col 4)
  [161, 141, 128, 229, 210, 191], // BSC-020 (row 4, col 5)
  [116, 96, 89, 150, 96, 84], // BSC-021 (row 5, col 1)
  [125, 105, 98, 184, 131, 108], // BSC-022 (row 5, col 2)
  [134, 114, 109, 181, 144, 136], // BSC-023 (row 5, col 3)
  [144, 124, 117, 195, 165, 160], // BSC-024 (row 5, col 4)
  [153, 133, 127, 221, 198, 190], // BSC-025 (row 5, col 5)
  [104, 94, 89, 158, 118, 96], // BSC-026 (row 6, col 1)
  [114, 104, 100, 149, 122, 110], // BSC-027 (row 6, col 2)
  [123, 113, 108, 166, 144, 136], // BSC-028 (row 6, col 3)
  [133, 122, 117, 205, 185, 174], // BSC-029 (row 6, col 4)
  [143, 133, 129, 213, 198, 190], // BSC-030 (row 6, col 5)
  [85, 78, 75, 110, 74, 66], // BSC-031 (row 7, col 1)
  [100, 93, 90, 147, 111, 101], // BSC-032 (row 7, col 2)
  [113, 106, 103, 173, 147, 141], // BSC-033 (row 7, col 3)
  [128, 121, 118, 201, 180, 178], // BSC-034 (row 7, col 4)
  [142, 135, 132, 216, 204, 202], // BSC-035 (row 7, col 5)
  [95, 88, 81, 140, 109, 80], // BSC-036 (row 8, col 1)
  [105, 98, 91, 134, 112, 92], // BSC-037 (row 8, col 2)
  [114, 107, 100, 154, 136, 120], // BSC-038 (row 8, col 3)
  [123, 116, 109, 168, 154, 142], // BSC-039 (row 8, col 4)
  [134, 127, 119, 184, 174, 168], // BSC-040 (row 8, col 5)
];

// Suggest the closest Base Skin Color swatches for a sampled photo skin
// tone. Returns the top `count` ranked by CIEDE2000 against rendered
// in-game colors. Suggestion only — the caller must get user
// confirmation before writing the choice.

// Visual option picker catalog. Thumbnails captured in the Day 2 master
// run (2026-11-04): rendered in-game stills, one per option, cropped to
// the feature. Lets the user PICK hair/beard/etc. by sight instead of
// guessing blind from a count. Tattoo/Mark has no per-option renders
// (not captured) and stays manual.
const optionThumbs = {
  "Face Preset": { prefix: "face-preset", idPrefix: "FacePreset", count: 10, cols: 3 },
  Hair: { prefix: "hair", idPrefix: "Hair", count: 20, cols: 3 },
  Brow: { prefix: "brow", idPrefix: "Brow", count: 11, cols: 3 },
  Beard: { prefix: "beard", idPrefix: "Beard", count: 17, cols: 3 },
  Eyelashes: { prefix: "eyelashes", idPrefix: "Eyelashes", count: 5, cols: 3 },
  Glasses: { prefix: "glasses", idPrefix: "Glasses", count: 9, cols: 3 },
  "Size of Pupils": { prefix: "pupils", idPrefix: "Pupil", count: 3, cols: 3 },
};

function suggestBaseSkin(skinRgb, count = 3) {
  if (!skinRgb) return [];
  return rankSkinSwatches(skinRgb, baseSkinSwatches).slice(0, count);
}

function infer(points, blendshapes, imageSize) {
  const m = computeMetrics(points, blendshapes, imageSize);
  const { values, notes } = buildDefaults(config);
  applySharedInference(values, notes, m);
  applyReference(values, notes);
  const confidence = calculateConfidence(m);
  return { values, notes, metrics: m, confidence, checks: confidenceChecks(m) };
}

function sample() {
  const { values, notes } = buildDefaults(config);
  applyReference(values, notes);
  values["Nose Size"] = 126;
  values["Eye Position"] = 158;
  values["Lip Shape"] = 168;
  values["Mouth Width"] = 154;
  values["Jaw Width"] = 142;
  values["Chin Height"] = 118;
  Object.keys(values).forEach((key) => (notes[key] = "calibration"));
  const metrics = {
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
  return { values, notes, metrics, confidence: 0.62 };
}

const config = {
  id: "bloodborne",
  name: "Bloodborne",
  platform: "PS4",
  tagline: "Upload a face and get a 0-255 slider sheet for recreating it in Bloodborne.",
  accent: "#8d2f26",
  sliderGroups,
  choices,
  choiceNotes,
  choiceOptions,
  endpoints,
  reference,
  baseSkinSwatches,
  suggestBaseSkin,
  optionThumbs,
  menuNote:
    "Inventory verified against the Day 1 creator walkthrough (2026-11-01): " +
    "10 face presets, 20 hairstyles, 17 beards, 11 brows, 5 eyelash sets. " +
    "\"Reference\" rows show values observed on the recorded character — not verified defaults.",
  infer,
  sample,
};

export default config;
export { applyReference, reference, endpoints, choiceOptions, baseSkinSwatches, suggestBaseSkin, optionThumbs };