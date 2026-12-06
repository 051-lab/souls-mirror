# Souls Mirror

Souls Mirror is a browser-based character-creation assistant for the **Soulsborne** series
(**Demon's Souls**, **Dark Souls 1–3**, **Bloodborne**, **Elden Ring**). Upload a clear face
image and it estimates a practical 0-255 slider sheet for recreating that face in-game.

It is re-branded from the original "Hunter's Mirror" Bloodborne tool into a multi-game engine
so every game shares the same analyzer while keeping its own menus and values.

## Supported Games

| Game            | Platform   | Status            |
| --------------- | ---------- | ----------------- |
| Bloodborne      | PS4        | Working prototype |
| Demon's Souls   | PS3        | Added — verify menu names against your copy |
| Dark Souls I / Remastered | PS3 / 360 / PC | Added — needs validation |
| Dark Souls II–III | —        | Planned           |
| Elden Ring      | —          | Planned           |

## How It Works

- Client-side image upload; the source photo stays in the browser (never uploaded).
- MediaPipe Face Landmarker analyzes face proportions (eye spacing, mouth width, jaw width,
  chin height, nose length, and more).
- Each game config (`src/games/*.js`) maps those measurements to that game's 0-255 menus.
  The shared geometry mapping lives in `src/engine.js`.
- Photo-quality checks plus measured feature ratios (not a likeness percentage).
- Geometry is measured with the source image dimensions, so padding/cropping and uniform resizing do not distort the same landmark proportions. This is still a heuristic, not a game-calibrated solver.
- Bloodborne: 40 recorded base-skin swatches for relative ranking, photo color sampling and 75 existing visual option thumbnails.
- Export the full sheet as **JSON** or **CSV** for manual entry in-game.

## Project Structure

```
src/
  engine.js            # shared metrics + Souls-family inference + helpers
  games/
    index.js            # game registry + lookup
    bloodborne.js       # Bloodborne config + inference
    demonssouls.js      # Demon's Souls config + inference
  main.js               # multi-game boot, UI, MediaPipe, export
  styles.css
```

## Run Locally

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`). The game-switcher chips at
the top change which slider sheet is calculated.

## Build

```bash
npm run build
npm run preview
```

The production build is a static site (Vite) and can be hosted anywhere — Netlify, GitHub
Pages, or Cloudflare Pages.

## Development and calibration

Use a recent Node release (22.12+ or 24 suggested).

```bash
npm ci
npm test
npm run build
# Optional browser integration smoke test:
npx playwright install chromium
npm run test:browser
```

The browser test uses synthetic landmark fixtures in place of the external
MediaPipe model; it verifies app integration and exports, not real model accuracy.
Set `CHROMIUM_PATH` to an installed compatible browser if needed.

The [Bloodborne calibration pilot](research/calibration/README.md) describes
a reproducible experiment: 41 configurations across three views (123 planned
captures). The plan and checklist ship with zero measurements and can be
regenerated using `npm run -s calibration:plan` or
`npm run -s calibration:plan -- --csv`. Record actual evidence locally.

## Public Release Notes

- Face analysis runs fully in the browser; no photos leave the device.
- MediaPipe (Tasks Vision) is loaded from CDN. On machines that reject the GPU WASM delegate
  the tool automatically falls back to CPU.
- Fan project, unofficial. Menu systems belong to FromSoftware / Sony. Not a save editor and
  does not attempt exact in-game mesh reconstruction.

## Roadmap

1. Build a calibration dataset from known slider sheets + in-game screenshots; tune mappings.
2. Improve existing photo color sampling and skin swatch ranking with controlled captures and lighting.
3. Improve the existing editable review mode; compare source to actual in-game results.
4. Validate Dark Souls I and Demon's Souls (PS3); add Demon's Souls (PS5 remake), Dark Souls II–III, and Elden Ring game modules.
5. Shareable community "Souls sliders" export layout.

## Research Basis

Slider taxonomy is based on public character-creation documentation:

- https://www.bloodborne-wiki.com/p/sliders.html
- https://bloodborne-archive.fandom.com/wiki/Face_Details
- https://demonssouls.wiki.fextralife.com/Character+Creation
- http://soulsmodding.wikidot.com/param:faceparam
- https://gamefaqs.gamespot.com/boards/954345-demons-souls/57710346 (PS3 character-creation thread)