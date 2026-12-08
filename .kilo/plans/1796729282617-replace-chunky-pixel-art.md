# Replace "chunky pixel art" with "pixel art"

## Goal

Remove the word "chunky" from the avatar art docs/templates and the recorded prompt files so the style keyword is plain "pixel art". No behavior, code, or generated PNG changes.

## Decision

- Replace the exact phrase **"chunky pixel art" → "pixel art"** in all live (non-`_deprecated`) docs, template blocks, and generated prompt text.
- Also normalize the one related descriptive use **"chunky blocks" → "crisp blocks"** in `SPRITE_CODEX.md:306` for consistency (it is the same stylistic emphasis, not the exact phrase). If you prefer a strictly literal replacement, skip this single line.
- Keep all surrounding language ("large crisp blocks", "square block grid", "crisp square blocks", 8x grid, 128x128 pipeline) unchanged. Only the "chunky" keyword is being dropped.
- Leave `_deprecated/` untouched (out of scope per `AGENTS.md`).
- No `CHANGELOG.md` entry: this is documentation/prompt text, not app behavior (see `AGENTS.md` Changelog rule).

## Files and exact edits

### Docs

1. `docs/avatar/SPRITE_CODEX.md` — 7 exact-phrase hits + 1 related:
   - L23: `asks for chunky pixel art with large crisp blocks` → `asks for pixel art with large crisp blocks`
   - L39: `asking for chunky pixel art with large crisp blocks` → `asking for pixel art with large crisp blocks`
   - L144: `asks for chunky pixel art with large crisp blocks` → `asks for pixel art with large crisp blocks`
   - L304: `asks for chunky pixel art with large crisp blocks` → `asks for pixel art with large crisp blocks`
   - L325 (master-sheet template): `clean chunky pixel art with crisp square blocks` → `clean pixel art with crisp square blocks`
   - L612 (hero-pose template): `Render as chunky pixel art on a consistent square block grid` → `Render as pixel art on a consistent square block grid`
   - L1170 (checklist): `asks for chunky pixel art with large crisp blocks` → `asks for pixel art with large crisp blocks`
   - L306 (related): `asks for chunky blocks rather than a specific N` → `asks for crisp blocks rather than a specific N`

2. `docs/avatar/ANIMATION.md` — 1 hit:
   - L92: `asks for chunky pixel art on an 8x block grid` → `asks for pixel art on an 8x block grid`

3. `docs/avatar/USAGE_GUIDE.md` — already says "pixel art"; no change.

### Generated prompt text (7 files under `docs/avatar/assets/generated/prompts/`)

- `int-cha-costume-t0.prompt.txt` L3: `Render as chunky pixel art on a consistent square block grid` → `Render as pixel art on a consistent square block grid`
- `int-dex-costume-t0.prompt.txt` L3: same replacement
- `int-str-costume-t0.prompt.txt` L3: same replacement
- `str-dex-costume-t0.prompt.txt` L3: same replacement
- `int-cha-master-sheet.prompt.txt` L3: `Native 1024x1024 (1:1), clean chunky pixel art with crisp square blocks and hard square edges:` → `Native 1024x1024 (1:1), clean pixel art with crisp square blocks and hard square edges:`
- `int-dex-master-sheet.prompt.txt` L3: same master-sheet replacement
- `int-str-master-sheet.prompt.txt` L3: same master-sheet replacement

No JSON sidecars or other files contain "chunky" (verified), so nothing else changes.

## Execution steps

1. Apply the exact string replacements above with targeted edits (prefer per-file `replaceAll` of `chunky pixel art`→`pixel art`, then the single L306 `chunky blocks`→`crisp blocks`).
2. Do not touch `_deprecated/`.

## Validation

- `grep -rIn --exclude-dir=.git --exclude-dir=_deprecated --exclude-dir=node_modules -i 'chunky' .` returns no matches.
- Spot-check that `pixel art` is still present in `SPRITE_CODEX.md`, `ANIMATION.md`, and the 7 prompt files.
- Confirm `_deprecated/` still contains its original "chunky" text (unchanged).

## Risk / caveat

The `.prompt.txt` files are recorded generation artifacts; editing them makes the stored prompt differ from what originally produced the PNGs. This is intended per the request (they are treated as living templates), but note it in the commit message if provenance matters.
