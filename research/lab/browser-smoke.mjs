// Local browser integration test. Uses deterministic landmark fixtures to
// isolate the application from external MediaPipe downloads; this is not a
// test of real-photo detection accuracy or in-game character rendering.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { fixture } from "./geometry-fixture.mjs";
import { buildDefaults } from "../../src/engine.js";
import { getGame } from "../../src/games/index.js";
import { readFile } from "node:fs/promises";

let server, browser, baseUrl;
before(async () => {
  server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  await server.listen();
  baseUrl = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

const shapes = {
  400: fixture({ width: 400, height: 400 }),
  portrait: fixture({ width: 400, height: 800 }, 1, [0, 185]),
};
const fakeVisionModule = `
export class FilesetResolver {
  static async forVisionTasks() { return {}; }
}
export class FaceLandmarker {
  static async createFromOptions() {
    return { detect(image) {
      const w = image.naturalWidth;
      if (w === 401) return { faceLandmarks: [] };
      if (w === 402) throw new Error("Synthetic detector failure");
      const shapes = ${JSON.stringify(shapes)};
      return {faceLandmarks: [image.naturalHeight === 800 ? shapes.portrait : shapes[400]], faceBlendshapes: [{categories: []}]};
    }};
  }
}
`;

async function withPage(fn) {
  const page = await browser.newPage({ acceptDownloads: true });
  try {
    // Only substitute the remote model module. All UI, render, export,
    // inference, and color-sampling code runs as built.
    await page.route("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs", route =>
      route.fulfill({ status: 200, contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body: fakeVisionModule }));
    await page.goto(baseUrl);
    await page.getByText("Ready. Upload a face image").waitFor({ timeout: 10000 });
    await fn(page);
  } finally {
    await page.close();
  }
}

async function upload(page, name, width, height, expected) {
  const data = await page.evaluate(({ width, height }) => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#95694d";
    ctx.fillRect(0, 0, width, height);
    return c.toDataURL("image/png").split(",")[1];
  }, { width, height });
  await page.locator("#fileInput").setInputFiles({ name, mimeType: "image/png", buffer: Buffer.from(data, "base64") });
  await page.locator(".status").getByText(expected).waitFor({ timeout: 5000 });
}

async function exportSheet(page) {
  const event = page.waitForEvent("download");
  await page.locator("#exportJson").click();
  const download = await event;
  return JSON.parse(await readFile(await download.path(), "utf8"));
}

test("browser passes real image dimensions through the game adapter", async () => withPage(async page => {
  await upload(page, "square.png", 400, 400, "Analyzed square.png");
  const square = await exportSheet(page);
  await upload(page, "portrait.png", 400, 800, "Analyzed portrait.png");
  const portrait = await exportSheet(page);
  assert.equal(square.values.Head, 187);
  assert.equal(portrait.values.Head, square.values.Head);
  assert.equal(portrait.values["Nose Slant"], square.values["Nose Slant"]);
  assert.equal(portrait.meta.photoQuality, square.meta.photoQuality);
}));

for (const [name, width, message] of [
  ["no-face", 401, "No face found"],
  ["detector-error", 402, "Analysis failed"],
  ["invalid-image", null, "could not be loaded"],
]) {
  test(`${name} cannot export the previous photo's slider values or filename`, async () => withPage(async page => {
    await upload(page, "previous.png", 400, 400, "Analyzed previous.png");
    const previous = await exportSheet(page);
    assert.equal(previous.meta.photo, "previous.png");
    assert.notEqual(previous.values.Head, 128);
    if (width) {
      await upload(page, `${name}.png`, width, 400, message);
    } else {
      await page.locator("#fileInput").setInputFiles({ name: "invalid-image.png", mimeType: "image/png", buffer: Buffer.from("not a PNG") });
      await page.locator(".status").getByText(message).waitFor({ timeout: 5000 });
    }
    const fresh = await exportSheet(page);
    assert.equal(fresh.meta.photo, null);
    assert.equal(fresh.meta.photoQuality, 0);
    assert.deepEqual(fresh.values, buildDefaults(getGame("bloodborne")).values);
  }));
}
