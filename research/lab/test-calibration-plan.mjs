import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import bloodborne from "../../src/games/bloodborne.js";
import { createPilotPlan, captureCsv } from "./calibration-plan.mjs";

test("pilot is deterministic, game-specific and entirely unmeasured", () => {
  const plan = createPilotPlan();
  assert.ok(plan, "A pilot plan must be generated");
  assert.deepEqual(plan, createPilotPlan());
  assert.equal(plan.game, "bloodborne");
  assert.equal(plan.status, "planned");
  assert.equal(plan.baseline.observedValues, null);
  assert.equal(plan.configurations.length, 41);
  assert.equal(plan.configurations[0].id, "bb-pilot-baseline");
  assert.deepEqual(plan.configurations[0].change, null);
  assert.equal(plan.configurations.reduce((n, c) => n + c.captures.length, 0), 123);
});

test("ten known slider keys each vary independently at four levels", () => {
  const plan = createPilotPlan();
  assert.ok(plan);
  assert.equal(Object.keys(plan.baseline.targetOverrides).length, 10);
  const groups = bloodborne.sliderGroups.flatMap(g => g.sliders.map(([, key]) => key));
  const values = [0, 64, 192, 255];
  for (const [slider, baseline] of Object.entries(plan.baseline.targetOverrides)) {
    assert.ok(groups.includes(slider), slider);
    assert.ok(!(slider in bloodborne.choices));
    assert.equal(baseline, 128);
    const cases = plan.configurations.slice(1).filter(c => c.change?.slider === slider);
    assert.deepEqual(cases.map(c => c.change.value), values);
    for (const c of cases) assert.equal(c.change.from, baseline);
  }
  assert.equal(new Set(plan.configurations.map(c => c.id)).size, 41);
  assert.equal(plan.baseline.requiredSettings.length, groups.length - 1);
  assert.ok(!plan.baseline.requiredSettings.includes("Similar Face"));
});

test("every case has three unique pending captures and CSV is a 123-row checklist", () => {
  const plan = createPilotPlan();
  assert.ok(plan);
  const captures = plan.configurations.flatMap(c => c.captures);
  assert.equal(new Set(captures.map(c => c.filename)).size, 123);
  for (const c of plan.configurations) {
    assert.deepEqual(c.captures.map(x => x.view), ["front", "left-three-quarter", "left-profile"]);
    assert.ok(c.captures.every(x => x.status === "pending" && x.sha256 === null));
  }
  const csv = captureCsv(plan);
  const lines = csv.trimEnd().split("\n");
  assert.equal(lines.length, 124);
  assert.equal(lines[0], '"configuration","slider","baseline","target","view","filename","status","observed_value","sha256","notes"');
  assert.match(lines[1], /"bb-pilot-baseline".*"front".*"pending"/);
  assert.ok(!csv.includes("verified"));
});


test("checked-in pilot manifests match the generator", async () => {
  const plan = createPilotPlan();
  const dir = new URL("../calibration/", import.meta.url);
  assert.equal(await readFile(new URL("pilot-plan.json", dir), "utf8"), JSON.stringify(plan, null, 2) + "\n");
  assert.equal(await readFile(new URL("capture-checklist.csv", dir), "utf8"), captureCsv(plan));
});
