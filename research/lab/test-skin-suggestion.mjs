// Test for the Base Skin Color suggestion pipeline (no browser needed).
// Run: node research/lab/test-skin-suggestion.mjs
import {
  sampleSkinColor,
  srgbToLab,
  ciede2000,
  rankSkinSwatches,
} from "../../src/engine.js";
import { baseSkinSwatches, suggestBaseSkin } from "../../src/games/bloodborne.js";

function makeImage(width, height, painter) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = painter(x, y);
      const i = (y * width + x) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  return { data, width, height };
}

function pointsFrom(map) {
  const pts = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  for (const [i, xy] of Object.entries(map)) pts[Number(i)] = { x: xy[0], y: xy[1] };
  return pts;
}

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? ": " + detail : ""}`);
  if (!cond) failures++;
};
const approx = (a, b, tol) => Math.abs(a - b) <= tol;

// --- srgbToLab: known reference values ---
{
  const white = srgbToLab([255, 255, 255]);
  check("lab white L~100", approx(white[0], 100, 0.01), JSON.stringify(white.map((v) => +v.toFixed(2))));
  check("lab white a,b~0", approx(white[1], 0, 0.05) && approx(white[2], 0, 0.05));
  const black = srgbToLab([0, 0, 0]);
  check("lab black L~0", approx(black[0], 0, 0.01), JSON.stringify(black.map((v) => +v.toFixed(2))));
  const red = srgbToLab([255, 0, 0]);
  check(
    "lab red ~[53.24, 80.11, 67.22]",
    approx(red[0], 53.24, 0.05) && approx(red[1], 80.11, 0.05) && approx(red[2], 67.22, 0.05),
    JSON.stringify(red.map((v) => +v.toFixed(2))),
  );
}

// --- ciede2000: identity + symmetry ---
{
  const a = srgbToLab([150, 110, 90]);
  const b = srgbToLab([120, 90, 80]);
  check("dE identical = 0", ciede2000(a, a) === 0, String(ciede2000(a, a)));
  check("dE symmetric", approx(ciede2000(a, b), ciede2000(b, a), 1e-9),
    `${ciede2000(a, b).toFixed(4)} vs ${ciede2000(b, a).toFixed(4)}`);
  check("dE positive for different colors", ciede2000(a, b) > 1, ciede2000(a, b).toFixed(2));
}

// --- rankSkinSwatches: exact match ranks first at dE 0, sorted ---
{
  const ranked = rankSkinSwatches([205, 177, 156], baseSkinSwatches);
  check("ranks all 40", ranked.length === 40, String(ranked.length));
  check("exact rendered match is top at dE 0",
    ranked[0].id === "BSC-001" && ranked[0].deltaE === 0,
    `${ranked[0].id} dE=${ranked[0].deltaE}`);
  const sorted = ranked.every((r, i, arr) => i === 0 || arr[i - 1].deltaE <= r.deltaE);
  check("sorted ascending by dE", sorted);
  check("ids are positional BSC-001..040",
    ranked.every((r) => /^BSC-\d{3}$/.test(r.id)) &&
    new Set(ranked.map((r) => r.id)).size === 40);
  const bsc23 = ranked.find((r) => r.id === "BSC-023");
  check("row/col grid position", bsc23.row === 5 && bsc23.col === 3,
    `BSC-023 -> R${bsc23.row}C${bsc23.col}`);
}

// --- suggestBaseSkin: top-3 default, honors count ---
{
  const top3 = suggestBaseSkin([150, 110, 90]);
  check("suggests 3 by default", top3.length === 3, top3.map((s) => s.id).join(","));
  check("null skin -> []", suggestBaseSkin(null).length === 0);
  const top5 = suggestBaseSkin([150, 110, 90], 5);
  check("count param honored", top5.length === 5);
}

// --- sampleSkinColor: solid skin-tone image reads back ---
{
  const img = makeImage(200, 200, () => [180, 130, 105]);
  const pts = pointsFrom({ 10: [0.5, 0.2], 152: [0.5, 0.8], 2: [0.5, 0.5], 234: [0.3, 0.5], 454: [0.7, 0.5] });
  const skin = sampleSkinColor(img, pts);
  check(
    "solid skin image samples back",
    skin && approx(skin[0], 180, 2) && approx(skin[1], 130, 2) && approx(skin[2], 105, 2),
    JSON.stringify(skin),
  );
}

// --- sampleSkinColor: blue-dominant regions are rejected ---
{
  const img = makeImage(200, 200, () => [60, 80, 160]); // blue, not skin
  const pts = pointsFrom({ 10: [0.5, 0.2], 152: [0.5, 0.8], 2: [0.5, 0.5], 234: [0.3, 0.5], 454: [0.7, 0.5] });
  check("non-skin image -> null", sampleSkinColor(img, pts) === null);
}

// --- sampleSkinColor: needs 468+ landmarks ---
{
  const img = makeImage(50, 50, () => [180, 130, 105]);
  check("too few points -> null", sampleSkinColor(img, [{ x: 0.5, y: 0.5 }]) === null);
}

console.log(failures ? `\n${failures} FAILURES` : "\nAll skin-suggestion checks passed.");
process.exit(failures ? 1 : 0);
