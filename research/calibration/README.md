# Bloodborne calibration pilot — planned, not measured

**Goal:** measure the response of ten numeric character-creator controls, not recreate or redistribute the game's renderer. This pilot contains a deterministic checklist, not game data or evidence that likeness has improved.

## Files
- `pilot-plan.json`: 41 planned configurations and 123 pending captures.
- `capture-checklist.csv`: spreadsheet-friendly capture log with an observed-value, SHA-256 and notes column.
- `../lab/calibration-plan.mjs`: generates both from the currently checked-in Bloodborne menu schema.

Regenerate without editing production code:

```sh
node research/lab/calibration-plan.mjs > research/calibration/pilot-plan.json
node research/lab/calibration-plan.mjs --csv > research/calibration/capture-checklist.csv
```

Copy the plan and checklist into the ignored `research/calibration/local/` directory before recording evidence. Keep personal photos, save files, game files and screenshots local.

## Capture protocol

1. Use a game installation you are authorized to study. Record exact title ID, game version, runtime (console or emulator), runtime version, resolution, capture tool and any enabled mods. Do not assume that a compatibility runtime or emulator works on a particular PC.
2. Create an **original disposable test character**. Use one consistently recorded face preset, neutral expression, clearly visible facial geometry, no obstructing hair/glasses, fixed lighting and camera distance. Record the full observed state required by the manifest (129 settings; Similar Face is an action, not a setting). Set the ten pilot controls to **128 as an experimental baseline**, not as a claim that 128 is their default. Capture the menus or otherwise keep an auditable record of the actual settings.
3. Capture the baseline face at the front, left three-quarter (~45°) and left profile (~90°) with consistent framing and exposure. Record view orientation and exact camera settings where available. Wait for the view to settle. Save lossless images if possible.
4. For each of the ten controls, restore the verified baseline, set exactly the planned target (0, 64, 192 or 255), verify the actual displayed value, and capture all three views. Do not silently assume the change was isolated: note any coupled changes and restore or explicitly record them. Do not use Similar Face.
5. Fill observed value, file hash and status only after checking the actual capture. Leave invalid/missing rows pending or mark rejected with a reason. Check for duplicate images, animation, overlays obscuring the face, camera drift and clipping. Repeat the baseline at intervals to quantify drift (extra captures, not included in the 123 total).
6. Preserve the original captured files as local evidence; analyze derived geometry features, never invent missing screenshots or values. Record analysis model version and measurement code commit.

## Ten parameter sweeps

Nose Size, Eye Size, Eye Spacing, Mouth Width, Chin Length, Jaw Width, Face Protrusion, Nose Protrusion, Forehead Depth and Cheekbone Protrusion. The first six cover major front-view features; the others deliberately include depth-sensitive controls that the old single-view estimator cannot reliably identify.

## Acceptance gates

- **Capture feasibility:** all baseline fields verified, file hashes unique where a different image is expected, 123 accepted planned captures, consistent camera/lighting. No fake data.
- **Measurement feasibility:** determine whether game screenshots give stable landmarks across the repeated baseline and across each view; if a detector is unreliable on stylized faces, use reviewed manual landmarks or benchmark a suitable alternative rather than label noisy output ground truth.
- **Response estimation:** derive per-control response curves from measured observations and compare with existing heuristic predictions. Treat coupled/near-unobservable controls as uncertain.
- **Generalization:** repeat selected controls on a second original baseline and perform interaction experiments. Withhold independent configurations and identities; compare the legacy estimator and proposed solver on normalized landmark error and actual in-game output. A single baseline / one-factor-at-a-time experiment cannot justify a full 130-field solver or a likeness percentage.
- **Model integration:** benchmark local vision first, then optional cloud vision models on the same permitted data with explicit consent. No API key, game source, or large model is required for the capture checklist.

## Candidate research tools (not installed or live-tested by this change)

- [Souls Modding Wiki — Bloodborne](https://www.soulsmodding.com/doku.php?id=bb-refmat:main): public parameter and menu documentation; validate against the exact game build.
- [Bloodborne Wiki sliders](https://www.bloodborne-wiki.com/p/sliders.html): menu and community reference.
- [Smithbox](https://github.com/vawser/Smithbox): inspect supported fields where permitted. Support for a particular Bloodborne appearance editor must be checked.
- [Noxde Bloodborne Save Editor](https://github.com/Noxde/Bloodborne-save-editor): investigate appearance export/import on disposable offline saves only; verify schema, round trip, compatibility and licensing before integration.
- [shadPS4](https://github.com/shadps4-emu/shadPS4): candidate renderer for an authorized game installation; check correct face rendering and stability on the HP Victus before using captures as evidence.
- [Paleblood](https://github.com/Yharnam-Hunters/Paleblood) and [Bloodborne Recomp](https://github.com/bloodborne-native/bloodborne-recomp): public third-party research, not FromSoftware's original source. Review permitted public documentation and code only. No proprietary source or game assets are acquired or required for this project.

## Status

The plan is generated and tested. There are **zero observed calibration configurations and zero accepted game captures** in this change. Actual game/environment access remains a prerequisite for Phase 1.
