// Shared, game-agnostic numeric helpers and face-geometry measurement.
// Each game module builds its own slider inference on top of these.

export function clamp255(value) {
  return Math.max(0, Math.min(255, value));
}

export function inRange(value, min, max) {
  return value >= min && value <= max;
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
  const t = Math.max(0, Math.min(1, (value - inMin) / (inMax - inMin)));
  return outMin + t * (outMax - outMin);
}

// Turn a raw landmark ratio into a 0-255 integer slider value.
export function range255(value, inMin, inMax, outMin, outMax) {
  return Math.round(clamp255(mapRange(value, inMin, inMax, outMin, outMax)));
}

// Measure the same face geometry for every supported game so that slider
// mappings stay consistent across the Soulsborne family.
export function computeMetrics(points, blendshapes = [], imageSize) {
  const { width, height } = imageSize ?? {};
  if (![width, height].every((n) => Number.isFinite(n) && n > 0)) {
    throw new RangeError("Valid image dimensions are required for face measurements.");
  }

  // MediaPipe x and y are normalized to different axes of the source image.
  // Measure in pixel space, then normalize by facial distances; keep the raw
  // landmarks unchanged for preview drawing and photo color sampling.
  const p = (index) => {
    const point = points?.[index];
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new RangeError(`Invalid face landmark at index ${index}.`);
    }
    return { x: point.x * width, y: point.y * height };
  };
  const dist = (a, b) => Math.hypot(p(a).x - p(b).x, p(a).y - p(b).y);
  const y = (index) => p(index).y;
  const x = (index) => p(index).x;

  const faceHeight = dist(10, 152);
  const faceWidth = dist(234, 454);
  if (![faceHeight, faceWidth].every((n) => Number.isFinite(n) && n > 0)) {
    throw new RangeError("Degenerate face geometry; use a clearer face image.");
  }
  const eyeSpacing = dist(133, 362) / faceWidth;
  const leftEyeSize = dist(159, 145) / faceHeight;
  const rightEyeSize = dist(386, 374) / faceHeight;
  const eyeSize = (leftEyeSize + rightEyeSize) / 2;
  const eyeSlant = ((y(263) - y(362)) + (y(133) - y(33))) / 2 / faceHeight;
  const noseWidthRatio = dist(49, 279) / faceWidth;
  const noseLengthRatio = dist(168, 2) / faceHeight;
  const noseTipHeight = (y(2) - y(168)) / faceHeight;
  const mouthWidthRatio = dist(61, 291) / faceWidth;
  const lipThickness = dist(13, 14) / faceHeight;
  const mouthPosition = (y(13) - y(10)) / faceHeight;
  const chinHeight = dist(17, 152) / faceHeight;
  const jawWidthRatio = dist(172, 397) / faceWidth;
  const cheekWidthRatio = dist(147, 376) / faceWidth;
  const browHeight = ((y(70) + y(300)) / 2 - (y(159) + y(386)) / 2) / faceHeight;
  const faceRatio = faceHeight / faceWidth;
  // Normalize lateral offset by face width, not image width; crop and zoom
  // must not change the measured shape of the same face.
  const noseJog = (x(2) - (x(168) + x(152)) / 2) / faceWidth;
  const smile = blendshapes.find((shape) => shape.categoryName === "mouthSmileLeft")?.score || 0;
  const frown = blendshapes.find((shape) => shape.categoryName === "mouthFrownLeft")?.score || 0;

  return {
    faceRatio,
    eyeSpacing,
    eyeSize,
    eyeSlant,
    noseWidthRatio,
    noseLengthRatio,
    noseTipHeight,
    mouthWidthRatio,
    lipThickness,
    mouthPosition,
    chinHeight,
    jawWidthRatio,
    cheekWidthRatio,
    browHeight,
    noseJog,
    smile,
    frown,
  };
}

// Photo-quality checks (added detail 2026-10-25). Each check is one
// landmark ratio inside a plausible-human window. The score is the
// fraction passed — nothing more. It measures the PHOTO, not the
// likeness: it knows nothing about calibration, colors, or the
// in-game result, so the UI labels it "Photo quality", not "Match
// confidence". (Previous formula was 0.42 + 0.1 × passed, which gave
// even a photo failing every check a misleading 42%.)
export function confidenceChecks(m) {
  const check = (label, value, min, max) => ({
    label,
    value,
    min,
    max,
    passed: inRange(value, min, max),
  });
  return [
    check("Face ratio", m.faceRatio, 1.05, 1.75),
    check("Eye spacing", m.eyeSpacing, 0.16, 0.4),
    check("Nose width", m.noseWidthRatio, 0.18, 0.46),
    check("Mouth width", m.mouthWidthRatio, 0.25, 0.6),
    check("Lip thickness", m.lipThickness, 0.01, 0.08),
  ];
}

export function calculateConfidence(m) {
  const checks = confidenceChecks(m);
  return checks.filter((c) => c.passed).length / checks.length;
}

export function getConfidenceMessage(confidence, hasMetrics = false) {
  if (confidence >= 0.8) return "Good source photo — clean measurements.";
  if (confidence >= 0.6) return "Usable photo. Expect manual tuning around eyes, skin, hair, and depth sliders.";
  if (hasMetrics) return "Low photo quality. Use a cleaner front-facing image for better slider guesses.";
  return "Waiting for a face image.";
}

// How much of a sheet actually comes from the photo, vs rows that are
// neutral, manual, or placeholder. Notes counted as photo-driven:
// "inferred", "weak inference", "sampled", "expression-sensitive".
// This is the honest ceiling on likeness: a photo that scores 100%
// on quality but drives only half the sheet cannot produce a 100%
// likeness, and no single "match %" is shown until calibration data
// exists to back one.
export function photoDrivenCount(notes) {
  const drivenNotes = new Set(["inferred", "weak inference", "sampled", "expression-sensitive"]);
  const keys = Object.keys(notes);
  return {
    driven: keys.filter((k) => drivenNotes.has(notes[k])).length,
    total: keys.length,
  };
}

// Apply the shared Souls-family geometry->slider mapping. Only rows present in
// `values` are written, so a game that omits a slider simply ignores that line.
// Manual placeholders are left untouched (they stay at their default).
// DIRECTION CONVENTION: output ranges must match the in-game axis direction,
// verified against slider-bar screenshots (Day 2 capture). "Bigger metric ->
// bigger value" is WRONG for sliders whose max end is the smaller feature
// ([Wide|Narrow], [Long|Short]) or whose metric grows downward in image
// coords (y-down: bigger y-diff = lower feature). Twelve sliders were
// inverted on this exact mistake (fixed 2026-11-04); the direction-lock
// test guards them.
export function applySharedInference(values, notes, m) {
  const set = (key, raw, note = "inferred") => {
    if (!(key in values)) return;
    values[key] = Math.round(clamp255(raw));
    notes[key] = note;
  };

  set("Head", mapRange(m.faceRatio, 1.18, 1.55, 88, 202));
  set("Skin Tone", 128, "manual");
  set("Skin Color Layer 1", 128, "manual");
  set("Skin Color Layer 2", 128, "manual");
  set("Skin Color Layer 3", 178, "manual");
  set("Nose Bridge Color", 128, "manual");
  set("Cheek Color", 128, "manual");
  set("Laugh Lines", mapRange(m.frown + m.smile, 0, 0.7, 96, 172), "expression-sensitive");
  set("Nasolabial Fold", mapRange(m.frown + m.smile, 0, 0.7, 96, 172), "expression-sensitive");
  set("Apparent Age", mapRange(m.frown, 0, 0.45, 110, 176), "weak inference");
  set("Facial Aesthetic", mapRange(Math.abs(m.faceRatio - 1.35), 0, 0.25, 150, 88));
  set("Form Emphasis", mapRange(m.cheekWidthRatio, 0.7, 1.0, 92, 180));
  set("Nose Size", mapRange(m.noseWidthRatio, 0.23, 0.38, 206, 72)); // [Wide|Narrow]: wider nose -> smaller value
  set("Nose/Forehead Ratio", mapRange(m.noseLengthRatio, 0.18, 0.33, 76, 204));
  set("Vertical Facial Spacing", mapRange(m.mouthPosition, 0.61, 0.76, 206, 72)); // [Wide|Narrow]: more spread -> smaller value
  set("Facial Feature Slant", mapRange(m.eyeSlant, -0.035, 0.035, 84, 190));
  set("Horizontal Facial Spacing", mapRange(m.eyeSpacing, 0.2, 0.34, 202, 78)); // [Wide|Narrow]: more spread -> smaller value
  set("Forehead Depth", mapRange(m.faceRatio, 1.18, 1.55, 95, 184));
  set("Forehead Protrusion", mapRange(m.browHeight, -0.08, -0.025, 172, 84));
  set("Nose Bridge Height", mapRange(m.noseLengthRatio, 0.18, 0.33, 78, 214));
  set("Nose Bridge Width", mapRange(m.noseWidthRatio, 0.23, 0.38, 82, 198));
  set("Brow Ridge Height", mapRange(m.browHeight, -0.08, -0.025, 192, 72));
  set("Inner Brow Ridge", mapRange(m.eyeSpacing, 0.2, 0.34, 96, 184));
  set("Outer Brow Ridge", mapRange(m.eyeSize, 0.025, 0.065, 176, 84));
  set("Eye Position", mapRange(m.mouthPosition, 0.61, 0.76, 184, 92));
  set("Eye Size", mapRange(m.eyeSize, 0.025, 0.065, 80, 205));
  set("Eye Slant", mapRange(m.eyeSlant, -0.035, 0.035, 82, 200));
  set("Eye Spacing", mapRange(m.eyeSpacing, 0.2, 0.34, 214, 72)); // [Wide|Narrow]: wider spacing -> smaller value
  set("Nose Ridge Depth", mapRange(m.noseLengthRatio, 0.18, 0.33, 92, 184));
  set("Nose Ridge Length", mapRange(m.noseLengthRatio, 0.18, 0.33, 75, 210));
  set("Nose Position", mapRange(m.noseTipHeight, 0.17, 0.34, 196, 82)); // [Down|Up]: lower nose -> smaller value
  set("Nose Tip Height", mapRange(m.noseTipHeight, 0.17, 0.34, 216, 72)); // [Low|High]: lower tip -> smaller value
  set("Nose Height", mapRange(m.noseLengthRatio, 0.18, 0.33, 78, 212));
  // Provisional migration: the old ±0.04 image-width scale assumed a face
  // roughly half the image width. The new ±0.08 face-width scale is NOT
  // game-calibrated; replace it using observed slider responses.
  set("Nose Slant", mapRange(m.noseJog, -0.08, 0.08, 78, 190));
  set("Nostril Size", mapRange(m.noseWidthRatio, 0.23, 0.38, 82, 208));
  set("Nostril Width", mapRange(m.noseWidthRatio, 0.23, 0.38, 216, 72)); // [Wide|Narrow]: wider nostrils -> smaller value
  set("Nasal Size", mapRange(m.noseWidthRatio * m.noseLengthRatio, 0.045, 0.12, 78, 208));
  set("Cheekbone Height", mapRange(m.cheekWidthRatio, 0.7, 1.0, 90, 196));
  set("Cheekbone Width", mapRange(m.cheekWidthRatio, 0.7, 1.0, 72, 212));
  set("Cheek Thickness", mapRange(m.faceRatio, 1.18, 1.55, 82, 180)); // [Thick|Thin]: longer face -> thinner cheeks -> larger value
  set("Lip Shape", mapRange(m.lipThickness, 0.018, 0.06, 82, 214));
  set("Mouth Expression", mapRange(m.smile - m.frown, -0.2, 0.4, 82, 205), "expression-sensitive");
  set("Lip Fullness", mapRange(m.lipThickness, 0.018, 0.06, 72, 218));
  set("Lip Size", mapRange(m.mouthWidthRatio * m.lipThickness, 0.008, 0.036, 80, 206));
  set("Lip Thickness", mapRange(m.lipThickness, 0.018, 0.06, 78, 218));
  set("Mouth Position", mapRange(m.mouthPosition, 0.61, 0.76, 78, 210));
  set("Mouth Width", mapRange(m.mouthWidthRatio, 0.32, 0.52, 222, 76)); // [Wide|Narrow]: wider mouth -> smaller value
  set("Mouth-Chin Distance", mapRange(m.chinHeight, 0.05, 0.17, 74, 214));
  set("Chin Length", mapRange(m.chinHeight, 0.05, 0.17, 215, 74)); // [Long|Short]: longer chin -> smaller value
  set("Chin Size", mapRange(m.jawWidthRatio, 0.55, 0.86, 84, 202));
  set("Chin Height", mapRange(m.chinHeight, 0.05, 0.17, 78, 210));
  set("Chin Width", mapRange(m.jawWidthRatio, 0.55, 0.86, 218, 72)); // [Wide|Narrow]: wider chin -> smaller value
  set("Jaw Width", mapRange(m.jawWidthRatio, 0.55, 0.86, 220, 70)); // [Wide|Narrow]: wider jaw -> smaller value
  set("Jaw Contour", mapRange(m.faceRatio, 1.18, 1.55, 192, 74));
  set("Tone Around Eyes", mapRange(m.eyeSize, 0.025, 0.065, 170, 92));
  set("Eye Socket Brightness", mapRange(m.browHeight, -0.08, -0.025, 86, 172));
  set("Eyelid Brightness", mapRange(m.eyeSize, 0.025, 0.065, 160, 86));
  set("Lipstick 1", mapRange(m.lipThickness, 0.018, 0.06, 112, 154), "optional");
  set("Lipstick 2", mapRange(m.lipThickness, 0.018, 0.06, 112, 154), "optional");
}

// Build a fresh { values, notes } map for a game config. Numeric rows default
// to 128 (neutral); manual choices default to the label in game.choices.
export function buildDefaults(game) {
  const values = {};
  const notes = {};
  game.sliderGroups.forEach((group) => {
    group.sliders.forEach(([, key]) => {
      if (game.choices?.[key]) {
        values[key] = game.choices[key];
        notes[key] = game.choiceNotes?.[key] ?? "manual";
      } else {
        values[key] = 128;
        notes[key] = "neutral";
      }
    });
  });
  return { values, notes };
}

// ---- Photo color sampling (added 2026-10-25) ----
// The geometry mappings never sampled color: every RGB row stayed at
// neutral 128, which renders as mid-grey hair and pale skin in-game.
// These helpers sample real colors from the uploaded photo at
// landmark-anchored regions. They are pure functions over a plain
// { data, width, height } pixel buffer (no DOM), so they can be
// unit-tested without a browser.
//
// Landmark indices are MediaPipe Face Landmarker (468/478-point):
// 10 forehead top, 152 chin tip, 234/454 cheek sides, 70/300 brows,
// 159/386 upper eyelids, 172/397 jaw corners, 468/473 iris centers
// (478-point model only; eye-corner midpoints are the fallback).
// Skin rows are deliberately NOT sampled here: Bloodborne's Skin
// Color group has 7 values whose encoding is still undecoded, so
// guessing an RGB mapping for skin would be worse than leaving it
// manual. Tattoo/Glasses colors have no photo source either.

function medianChannel(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 128;
}

// Median RGB of pixels inside a small disc around a normalized
// landmark point. Returns null when the point is outside the image.
export function sampleDisc(image, point, radiusPx) {
  if (!point || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return null;
  const cx = Math.round(point.x * (image.width - 1));
  const cy = Math.round(point.y * (image.height - 1));
  const r = Math.max(1, Math.round(radiusPx));
  const rs = [];
  const gs = [];
  const bs = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      const i = (y * image.width + x) * 4;
      rs.push(image.data[i]);
      gs.push(image.data[i + 1]);
      bs.push(image.data[i + 2]);
    }
  }
  if (!rs.length) return null;
  return [medianChannel(rs), medianChannel(gs), medianChannel(bs)];
}

// Exact pixel at a normalized point (or null outside the image).
// Used by iris-ring sampling below.
export function samplePoint(image, point) {
  if (!point || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return null;
  const x = Math.round(point.x * (image.width - 1));
  const y = Math.round(point.y * (image.height - 1));
  const i = (y * image.width + x) * 4;
  return [image.data[i], image.data[i + 1], image.data[i + 2]];
}

// Darkest pixel (by luminance) inside a small disc. Used for
// eyelashes: the lash line is thin, so a median would return skin.
export function sampleDarkest(image, point, radiusPx) {
  if (!point || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return null;
  const cx = Math.round(point.x * (image.width - 1));
  const cy = Math.round(point.y * (image.height - 1));
  const r = Math.max(1, Math.round(radiusPx));
  let best = null;
  let bestLum = Infinity;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      const i = (y * image.width + x) * 4;
      const lum = 0.299 * image.data[i] + 0.587 * image.data[i + 1] + 0.114 * image.data[i + 2];
      if (lum < bestLum) {
        bestLum = lum;
        best = [image.data[i], image.data[i + 1], image.data[i + 2]];
      }
    }
  }
  return best;
}

function medianOfColors(colors) {
  const valid = colors.filter(Boolean);
  if (!valid.length) return null;
  return [
    medianChannel(valid.map((c) => c[0])),
    medianChannel(valid.map((c) => c[1])),
    medianChannel(valid.map((c) => c[2])),
  ];
}

export function samplePhotoColors(image, points) {
  const p = (i) => points[i];
  if (!points || points.length < 468) return null;
  const dist = (a, b) => Math.hypot(p(a).x - p(b).x, p(a).y - p(b).y);
  const faceHeight = dist(10, 152) || 0.5;
  const faceWidth = dist(234, 454) || 0.4;
  const px = Math.max(image.width, image.height);
  const small = Math.max(2, px * 0.006); // iris / eyelid scale
  const medium = Math.max(3, px * 0.012); // brow / beard scale
  const at = (x, y) => ({ x, y });

  // Hair: above the forehead, center + both sides, pooled by median.
  // Needs hair visible above the forehead; a tightly cropped or bald
  // photo will sample background instead — the sliders stay editable
  // so a bad sample can always be corrected by hand.
  const hair = medianOfColors([
    sampleDisc(image, at(p(10).x, p(10).y - 0.25 * faceHeight), medium),
    sampleDisc(image, at(p(10).x - 0.35 * faceWidth, p(10).y - 0.08 * faceHeight), medium),
    sampleDisc(image, at(p(10).x + 0.35 * faceWidth, p(10).y - 0.08 * faceHeight), medium),
  ]);
  // Brow: darkest pixel near each brow landmark. A median disc
  // fails here: brow landmarks sit on thin, sparse hair, so the
  // disc is mostly forehead skin and the median reads skin
  // (reported 2026-10-25: brow sampled 199,171,145 — skin tone).
  // Brow hair is darker than surrounding skin, so darkest-pixel
  // picks the hair. Limitation: very light-blond brows will read
  // darker than they truly are.
  const brow = medianOfColors([
    sampleDarkest(image, p(70), medium),
    sampleDarkest(image, p(300), medium),
  ]);
  // Beard: chin tip + lower-jaw midpoints. Only meaningful when a
  // beard style is chosen in-game; otherwise the color is unused.
  const beard = medianOfColors([
    sampleDisc(image, p(152), medium),
    sampleDisc(image, at((p(172).x + p(152).x) / 2, (p(172).y + p(152).y) / 2), medium),
    sampleDisc(image, at((p(397).x + p(152).x) / 2, (p(397).y + p(152).y) / 2), medium),
  ]);
  // Eyelashes: darkest pixel near the upper-eyelid line (the lash
  // line itself is too thin for a median to capture).
  const eyelash = medianOfColors([
    sampleDarkest(image, p(159), small),
    sampleDarkest(image, p(386), small),
  ]);
  // Pupils: sample a RING around each iris center, never the center
  // pixel itself. The iris center landmark sits on the pupil — the
  // dark hole in the middle of the iris — so the center pixel is
  // pupil color, not iris color (caught by Codex review 2026-10-25).
  // Two ring radii (0.10× and 0.16× eye-corner width) in four
  // diagonal directions give 8 samples. Samples that are near-black
  // (pupil, lash shadow) or near-white (glint, sclera) are dropped
  // before the median, because a single-radius ring still read dark
  // and muted on the Pexels test photo (reported 2026-10-25:
  // pupil 53,51,43). If every sample is dropped, fall back to the
  // unfiltered median rather than returning nothing.
  const sampleIris = (center, eyeWidthNorm) => {
    const samples = [];
    for (const k of [0.1, 0.16]) {
      const off = k * eyeWidthNorm;
      samples.push(
        samplePoint(image, at(center.x - off, center.y - off)),
        samplePoint(image, at(center.x + off, center.y - off)),
        samplePoint(image, at(center.x - off, center.y + off)),
        samplePoint(image, at(center.x + off, center.y + off)),
      );
    }
    const kept = samples.filter((c) => {
      if (!c) return false;
      const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      return lum >= 25 && lum <= 230;
    });
    return medianOfColors(kept.length ? kept : samples);
  };
  const iris =
    points.length >= 478
      ? { left: p(468), right: p(473) }
      : {
          left: at((p(33).x + p(133).x) / 2, (p(33).y + p(133).y) / 2),
          right: at((p(362).x + p(263).x) / 2, (p(362).y + p(263).y) / 2),
        };
  const leftPupil = sampleIris(iris.left, dist(33, 133));
  const rightPupil = sampleIris(iris.right, dist(362, 263));
  const pupil = medianOfColors([leftPupil, rightPupil]);

  return { hair, brow, beard, eyelash, pupil, leftPupil, rightPupil };
}

// Write sampled colors into a game's slider values. Only keys the
// game actually has are written; everything else keeps its value.
// A null color (region outside the photo) leaves that row untouched.
export function applyPhotoColors(values, notes, colors) {
  if (!colors) return;
  const set = (key, rgb) => {
    if (!rgb || !(key + " Red" in values)) return;
    values[key + " Red"] = rgb[0];
    values[key + " Green"] = rgb[1];
    values[key + " Blue"] = rgb[2];
    notes[key + " Red"] = "sampled";
    notes[key + " Green"] = "sampled";
    notes[key + " Blue"] = "sampled";
  };
  set("Hair Color", colors.hair);
  set("Brow Color", colors.brow);
  set("Beard Color", colors.beard);
  set("Eyelash Color", colors.eyelash);
  set("Pupil Color", colors.pupil);
  set("Right Pupil Color", colors.rightPupil);
  set("Left Pupil Color", colors.leftPupil);
}

// ---- Base skin color suggestion (added 2026-11-04) ----
// Bloodborne's Base Skin Color is a 40-swatch grid with no labels. The
// Day 2 master run measured the rendered in-game RGB of every swatch
// (calibration-grade, 2-3s settled holds). This samples the photo's
// skin tone and ranks the 40 swatches by CIEDE2000 color distance so
// the UI can SUGGEST the closest 2-3 for user confirmation — never
// a silent auto-set. Skin is the one color row that works this way:
// every other sampled row (hair, brow, ...) writes a direct RGB value,
// but Base Skin Color is a choice of swatch, so the output is a
// ranking, not a value.

// Median skin RGB from forehead center + both cheeks. Beards, shadows,
// and glints are mitigated by a skin-likeness filter (red-dominant,
// sane luminance) and the median; a bad sample stays correctable
// because the suggestion is always confirmed by hand.
export function sampleSkinColor(image, points) {
  const p = (i) => points[i];
  if (!points || points.length < 468) return null;
  const dist = (a, b) => Math.hypot(p(a).x - p(b).x, p(a).y - p(b).y);
  const faceHeight = dist(10, 152) || 0.5;
  const px = Math.max(image.width, image.height);
  const medium = Math.max(3, px * 0.012);
  const at = (x, y) => ({ x, y });

  const regions = [
    at(p(10).x, p(10).y + 0.18 * faceHeight), // forehead center
    at((p(234).x + p(2).x) / 2, (p(234).y + p(2).y) / 2), // left cheek
    at((p(454).x + p(2).x) / 2, (p(454).y + p(2).y) / 2), // right cheek
  ];

  const kept = [];
  for (const pt of regions) {
    if (!pt || pt.x < 0 || pt.x > 1 || pt.y < 0 || pt.y > 1) continue;
    const cx = Math.round(pt.x * (image.width - 1));
    const cy = Math.round(pt.y * (image.height - 1));
    const r = Math.max(1, Math.round(medium));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
        const i = (y * image.width + x) * 4;
        const cr = image.data[i];
        const cg = image.data[i + 1];
        const cb = image.data[i + 2];
        const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
        // Skin is red-dominant; drop shadows, glints, and beard hair.
        if (cr > cb && lum > 25 && lum < 245) kept.push([cr, cg, cb]);
      }
    }
  }
  if (!kept.length) return null;
  return [
    medianChannel(kept.map((c) => c[0])),
    medianChannel(kept.map((c) => c[1])),
    medianChannel(kept.map((c) => c[2])),
  ];
}

// sRGB (0-255) -> CIELAB (D65). Standard conversion.
export function srgbToLab([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const rl = lin(r);
  const gl = lin(g);
  const bl = lin(b);
  // XYZ (D65), scaled to 0-100
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) * 100;
  const y = (rl * 0.2126 + gl * 0.7152 + bl * 0.0722) * 100;
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) * 100;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const xn = 95.047;
  const yn = 100.0;
  const zn = 108.883;
  const fx = f(x / xn);
  const fy = f(y / yn);
  const fz = f(z / zn);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

// CIEDE2000 color distance (kL = kC = kH = 1). Lower = closer.
export function ciede2000([l1, a1, b1], [l2, a2, b2]) {
  const deg = Math.PI / 180;
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const cBar = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(Math.pow(cBar, 7) / (Math.pow(cBar, 7) + Math.pow(25, 7))));
  const a1p = a1 * (1 + g);
  const a2p = a2 * (1 + g);
  const c1p = Math.hypot(a1p, b1);
  const c2p = Math.hypot(a2p, b2);
  const h1p = Math.atan2(b1, a1p) / deg + (Math.atan2(b1, a1p) < 0 ? 360 : 0);
  const h2p = Math.atan2(b2, a2p) / deg + (Math.atan2(b2, a2p) < 0 ? 360 : 0);
  const dLp = l2 - l1;
  const dCp = c2p - c1p;
  let dhp;
  if (c1p * c2p === 0) {
    dhp = 0;
  } else if (Math.abs(h2p - h1p) <= 180) {
    dhp = h2p - h1p;
  } else if (h2p - h1p > 180) {
    dhp = h2p - h1p - 360;
  } else {
    dhp = h2p - h1p + 360;
  }
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin((dhp / 2) * deg);
  const lBarp = (l1 + l2) / 2;
  const cBarp = (c1p + c2p) / 2;
  let hBarp;
  if (c1p * c2p === 0) {
    hBarp = h1p + h2p;
  } else if (Math.abs(h1p - h2p) <= 180) {
    hBarp = (h1p + h2p) / 2;
  } else if (h1p + h2p < 360) {
    hBarp = (h1p + h2p + 360) / 2;
  } else {
    hBarp = (h1p + h2p - 360) / 2;
  }
  const t =
    1 -
    0.17 * Math.cos((hBarp - 30) * deg) +
    0.24 * Math.cos(2 * hBarp * deg) +
    0.32 * Math.cos((3 * hBarp + 6) * deg) -
    0.2 * Math.cos((4 * hBarp - 63) * deg);
  const dRo = 30 * Math.exp(-Math.pow((hBarp - 275) / 25, 2));
  const rC = 2 * Math.sqrt(Math.pow(cBarp, 7) / (Math.pow(cBarp, 7) + Math.pow(25, 7)));
  const sL = 1 + (0.015 * Math.pow(lBarp - 50, 2)) / Math.sqrt(20 + Math.pow(lBarp - 50, 2));
  const sC = 1 + 0.045 * cBarp;
  const sH = 1 + 0.015 * cBarp * t;
  const rT = -Math.sin(2 * dRo * deg) * rC;
  return Math.sqrt(
    Math.pow(dLp / sL, 2) +
      Math.pow(dCp / sC, 2) +
      Math.pow(dHp / sH, 2) +
      rT * (dCp / sC) * (dHp / sH),
  );
}

// Rank swatch entries [swR, swG, swB, renR, renG, renB] by CIEDE2000
// distance between the photo's skin tone and each swatch's RENDERED
// (in-game) color. Rendered — not the thumbnail — because the game's
// lighting/shader shifts tones (measured Day 1 + Day 2).
export function rankSkinSwatches(skinRgb, swatches) {
  const skinLab = srgbToLab(skinRgb);
  return swatches
    .map(([sr, sg, sb, rr, rg, rb], index) => {
      const id = `BSC-${String(index + 1).padStart(3, "0")}`;
      const rendered = [rr, rg, rb];
      return {
        id,
        row: Math.floor(index / 5) + 1, // grid position for finding it in-game
        col: (index % 5) + 1,
        swatch: [sr, sg, sb],
        rendered,
        deltaE: ciede2000(skinLab, srgbToLab(rendered)),
      };
    })
    .sort((a, b) => a.deltaE - b.deltaE);
}

export function download(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}