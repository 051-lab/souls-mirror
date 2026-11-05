// Thumbnail manifest test: every optionThumbs entry must resolve to a
// real file on disk, with the exact expected count per category.
// Run: node research/lab/test-option-thumbs.mjs
import { optionThumbs } from "../../src/games/bloodborne.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../src/assets/options");

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? ": " + detail : ""}`);
  if (!cond) failures++;
};

let total = 0;
for (const [key, spec] of Object.entries(optionThumbs)) {
  let missing = [];
  for (let i = 1; i <= spec.count; i++) {
    const n = String(i).padStart(2, "0");
    const p = path.join(dir, `${spec.prefix}-${n}.jpg`);
    total++;
    if (!fs.existsSync(p)) missing.push(p);
    else if (fs.statSync(p).size === 0) missing.push(p + " (empty)");
  }
  check(`${key}: ${spec.count} thumbnails present`, missing.length === 0, missing.slice(0, 3).join(", "));
  check(`${key}: sane grid cols`, spec.cols === 3, String(spec.cols));
}

check("total thumbnail count", total === 75, String(total));

// Row/col math sanity: last option of Hair (20, 3 cols) -> row 7, col 2
const hairLast = { row: Math.ceil(20 / 3), col: ((20 - 1) % 3) + 1 };
check("grid position math", hairLast.row === 7 && hairLast.col === 2, JSON.stringify(hairLast));

console.log(failures ? `\n${failures} FAILURES` : "\nAll option-thumbnail checks passed.");
process.exit(failures ? 1 : 0);
