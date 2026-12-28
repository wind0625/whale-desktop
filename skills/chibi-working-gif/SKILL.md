---
name: chibi-working-gif
description: >-
  Create transparent Q-version chibi working animations (animated GIF + smooth-alpha WebP)
  for desktop mascot widgets, AI assistant rosters, or new characters. Use when generating
  working-state GIFs/animations for existing helpers, onboarding a new character with both
  static and working sprites, or fixing jitter/halo in chibi sprite sheets.
---

# Chibi Working GIF & Animation Pipeline

End-to-end procedure to turn a character reference into a **head-locked, halo-free transparent working animation** (dual export: smooth 32-bit `.webp` for Electron/web UI + universal `.gif` for chat/docs sharing) and wire it into `whale-desktop`.

## Step 1: Lock Character Spec & Closed-Loop 4-Beat Cycle

Before generating pixels, define these 5 fields per character:
- **Reference image**: existing static avatar or roster sheet.
- **Signature identity**: hair color/style, hairpins/accessories, eyes, collar/outfit.
- **Prop + target pair**: NEVER hold an isolated tool in mid-air. Pair every tool with its visible work target so the action reads instantly at 48px:
  - Stylus/brush -> draws on a visible tilted mini tablet/canvas.
  - Wrench -> grips and turns a visible gear/hex nut.
  - Magnifying glass -> held right up to the eye OR sweeping across a visible scroll/tiny bug.
  - Keyboard -> both hands actively tapping keys.
- **Seamless closed-loop 4-beat cycle**: Frame 4 MUST physically bridge back into Frame 1 so infinite playback feels natural with zero teleportation:
  - Keep the working prop in the **same hand and same continuous arc/track** across all 4 frames.
  - Use a continuous **pendulum or orbital loop**: `F1 (start pose) -> F2 (mid-stroke) -> F3 (peak action / effect) -> F4 (smooth return-arc halfway back to F1)`.
- **Clean facial effects**: Keep sparkles/glints outside the pupils.

See [`references/prompt-template.md`](references/prompt-template.md) for the 2x2 closed-loop prompt template and role-prop presets.

## Step 2: Generate a Single 2x2 Sprite Sheet per Character

Always generate all 4 animation frames inside **one 2x2 square sheet** so face geometry, outline weight (`#203170`), and palette stay locked across all 4 frames:
- Pure solid `#FFFFFF` background with comfortable white margins around every sprite.
- Zero grid lines, borders, frame numbers, or text.
- Identical head size and head position across all 4 cells; animate only hands, working prop, subtle head/hair bounce, and small sparkles.

## Step 3: Cut Out, Head-Lock & Export Dual Animations

Run the bundled builder script for each generated sheet:

```powershell
python "skills/chibi-working-gif/scripts/build_chibi_anim.py" `
  "<sheet_image_path>" `
  "<output_dir>/work-slot-<N>" `
  --size 256 --fps 4.5 --check-out "<output_dir>/work_slot<N>_check.png"
```

What the script enforces automatically:
1. **Adaptive midpoint split**: locates the cleanest white seam near 50% X/Y so protruding props or ahoge are never sliced.
2. **Outline-safe flood-fill**: removes only outer `#FFFFFF` background + softens 1px anti-aliased fringe, keeping white collars, eyes, and bows intact.
3. **Head-locked alignment**: aligns upper-half horizontal centroid and bottom baseline across all 4 frames.
4. **Dual output**: smooth 32-bit `.webp` (for Electron) + universal `.gif` + 4-frame QA strip (`_check.png`).

## Step 4: Mandatory Visual QA

Inspect every `_check.png` strip and verify:
1. All 4 frames depict the exact same character and outfit as the static avatar.
2. No hair, ahoge, ears, or props are clipped at cell edges.
3. Dark-checker bottom row shows zero bright white halo and solid opaque white shirts/eyes.
4. Head size and position stay steady across Frames 1–4.
5. Action reads clearly at 48px and Frame 4 loops naturally back to Frame 1.

If white halo or eaten white shirt appears, re-run with `--bg-thresh 236` (more conservative) or `--bg-thresh 222` (more aggressive).

## Step 5: Wire Into Your Preset

1. Save `work-slot-<N>.webp` (or `work-lead.webp`) into `presets/<your-preset>/` (or `assets/`).
2. Point `"workAvatar"` in `presets/<your-preset>/personas.json` to that relative path.
3. Switch preset from the tray/right-click menu to preview live!
