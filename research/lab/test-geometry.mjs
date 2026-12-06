import test from "node:test";
import assert from "node:assert/strict";
import { computeMetrics } from "../../src/engine.js";
import { games } from "../../src/games/index.js";
import { fixture } from "./geometry-fixture.mjs";

const square = { width: 400, height: 400 };
const portrait = { width: 400, height: 800 };
const landscape = { width: 800, height: 400 };
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-10, `${label}: expected ${expected}, got ${actual}`);

test("physical landmark distances are correct in a portrait frame", () => {
  const m = computeMetrics(fixture(portrait), [], portrait);
  // These ratios are hand-derived from the fixture's pixel coordinates.
  near(m.faceRatio, 300 / 200, "face height/width");
  near(m.eyeSpacing, 54 / 200, "inner-eye spacing");
  near(m.mouthWidthRatio, 84 / 200, "mouth width");
  near(m.eyeSize, 14 / 300, "eye opening");
  near(m.noseWidthRatio, 60 / 200, "nose width");
  near(m.noseLengthRatio, Math.sqrt(10 ** 2 + 75 ** 2) / 300, "nose length");
  near(m.noseJog, 10 / 200, "nose lateral offset as fraction of face width");
});

test("all geometry metrics are invariant to aspect ratio, translation and uniform scaling", () => {
  const expected = computeMetrics(fixture(square), [], square);
  for (const [size, scale, offset] of [
    [portrait, 1, [0, 211]],
    [landscape, 1, [270, 0]],
    [{ width: 1000, height: 1600 }, 2, [107, 301]],
  ]) {
    const actual = computeMetrics(fixture(size, scale, offset), [], size);
    for (const key of Object.keys(expected)) near(actual[key], expected[key], key);
  }
});

for (const game of games) {
  test(`${game.name}: same face in different frames produces the same geometry-driven sheet`, () => {
    const a = game.infer(fixture(square), [], square);
    const b = game.infer(fixture(portrait, 1, [0, 185]), [], portrait);
    assert.deepEqual(b.values, a.values);
    assert.deepEqual(b.notes, a.notes);
    assert.equal(b.confidence, a.confidence);
    assert.equal(Object.keys(b.values).length, game.sliderGroups.flatMap(group => group.sliders).length);
  });
}

test("missing, zero and invalid image dimensions are rejected instead of silently mismeasuring", () => {
  for (const size of [undefined, { width: 0, height: 400 }, { width: 400, height: -1 }, { width: Infinity, height: 400 }]) {
    assert.throws(() => computeMetrics(fixture(square), [], size), /image dimensions/i);
  }
});

test("degenerate and non-finite landmarks cannot generate a slider sheet", () => {
  const points = fixture(square);
  points[152] = points[10];
  assert.throws(() => computeMetrics(points, [], square), /face geometry/i);
  points[152] = { x: NaN, y: 0.9 };
  assert.throws(() => computeMetrics(points, [], square), /landmark/i);
});
