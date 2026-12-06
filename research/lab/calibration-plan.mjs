// Planned captures only; no proprietary game data or fictional measurements.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import bloodborne from "../../src/games/bloodborne.js";
import { csvCell } from "../../src/engine.js";

const PILOT_SLIDERS = [
  "Nose Size",
  "Eye Size",
  "Eye Spacing",
  "Mouth Width",
  "Chin Length",
  "Jaw Width",
  "Face Protrusion",
  "Nose Protrusion",
  "Forehead Depth",
  "Cheekbone Protrusion",
];
const LEVELS = [0, 64, 192, 255];
const VIEWS = ["front", "left-three-quarter", "left-profile"];

export function createPilotPlan() {
  const requiredSettings = bloodborne.sliderGroups.flatMap(group =>
    group.sliders.map(([, key]) => key)).filter(key => key !== "Similar Face");
  for (const slider of PILOT_SLIDERS) {
    if (!requiredSettings.includes(slider) || slider in bloodborne.choices) {
      throw new Error(`Pilot slider is not a numeric Bloodborne field: ${slider}`);
    }
  }
  const configuration = (id, change) => ({
    id,
    change,
    captures: VIEWS.map(view => ({
      view,
      filename: `${id}--${view}.png`,
      status: "pending",
      sha256: null,
    })),
  });
  return {
    schemaVersion: 1,
    experiment: "bloodborne-slider-response-pilot",
    game: bloodborne.id,
    status: "planned",
    environment: { titleId: null, gameVersion: null, platform: null, captureTool: null },
    baseline: {
      id: "bb-pilot-baseline",
      targetOverrides: Object.fromEntries(PILOT_SLIDERS.map(slider => [slider, 128])),
      requiredSettings,
      observedValues: null,
    },
    configurations: [
      configuration("bb-pilot-baseline", null),
      ...PILOT_SLIDERS.flatMap((slider, index) =>
        LEVELS.map(value => configuration(
          `bb-pilot-s${String(index + 1).padStart(2, "0")}-v${String(value).padStart(3, "0")}`,
          { slider, from: 128, value },
        ))),
    ],
  };
}

export function captureCsv(plan) {
  const rows = [
    ["configuration", "slider", "baseline", "target", "view", "filename", "status", "observed_value", "sha256", "notes"],
    ...plan.configurations.flatMap(c => c.captures.map(capture => [
      c.id, c.change?.slider ?? "", c.change?.from ?? "", c.change?.value ?? "",
      capture.view, capture.filename, capture.status, "", "", "",
    ])),
  ];
  return rows.map(row => row.map(csvCell).join(",")).join("\n") + "\n";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--csv")) {
    console.error("Usage: node research/lab/calibration-plan.mjs [--csv]");
    process.exitCode = 1;
  } else {
    const plan = createPilotPlan();
    process.stdout.write(args[0] === "--csv" ? captureCsv(plan) : JSON.stringify(plan, null, 2) + "\n");
  }
}
