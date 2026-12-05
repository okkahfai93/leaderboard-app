# Warlord From-Scratch 64x64 Layer Rebuild

## Goal

Replace the LPC-composited Warlord tier with a from-scratch, hand-authored 64x64
Warlord built as separate gear categories over the **locked LPC male body, head,
and hair**. Build the front view only, use it in the Warlord tier card, and remove
the LPC turntable from the page.

The current v2 study (`warlord-detail-comparison.png`) is rejected. Do not extend
or reuse its polygon shapes. Keep it only as a negative reference and comparison
target.

## Locked decisions

- Production route: hand-authored category layers. No image-generation agent.
- Integration: Warlord card only. Remove the 180-degree turntable from the page.
- Design: clean plate + cape. No tabard. Red cape and gold-edged mantle carry the
  color; keep the armor silhouette fitted and readable.
- Canvas: 64x64 native, transparent. Export a 4x 256x256 card asset.
- Identity: exact LPC body/head/hair at frame **row 2, column 0** (front-facing
  walk pose). Do not redraw, resize, shift, or replace the face, hair, or body.
- Style target: the user will save the high-detail 64x64 reference sheet at
  `docs/avatar/experiments/style-reference.png`. Match its detail density,
  outline discipline, and shading budget; do **not** copy its characters or gear.
- Versioning: build in `docs/avatar/experiments/warlord-v3/`. Keep v2 assets and
  `docs/avatar/experiments/draw_warlord_detail.py` untouched for comparison.

## Prerequisites

Stop and report if any prerequisite is missing:

1. `docs/avatar/experiments/style-reference.png` exists.
2. LPC spritesheets are available at `/tmp/kilo/lpc-repo/spritesheets`, or
   `LPC_ASSETS` points to the `spritesheets` folder.
3. Read `.agents/skills/sprite-tier-generation/SKILL.md` for the identity lock,
   palette rules, layer order, and failure modes.
4. The current assets used for comparison exist:
   - `docs/avatar/assets/lpc/tiers/warlord.png` (LPC source)
   - `docs/avatar/assets/lpc/tiers/warlord-detail-draft.png` (rejected v2)
   - `docs/avatar/assets/lpc/tiers/warlord-detail-comparison.png`

## Deliverables and file layout

Create:

```text
docs/avatar/experiments/warlord-v3/
  README.md
  palette.json
  compose.py
  reference/
    body-64.png
    head-64.png
    hair-64.png
    landmark-overlay.png
  layers/
    00-body.png
    01-head.png
    02-hair.png
    10-cape-bg.png
    11-cape-fg.png
    12-mantle.png
    20-gorget.png
    21-cuirass.png
    22-pauldrons.png
    23-gauntlets.png
    24-belt-tassets.png
    25-greaves.png
    26-boots.png
    30-shield.png
    31-sword.png
  previews/
    silhouette-64.png
    silhouette-8x.png
    composite-64.png
    composite-8x.png
    card-128.png
    comparison.png
  output/
    warlord-v3-64.png
    warlord-v3-256.png
```

Final page asset:

```text
docs/avatar/assets/lpc/tiers/warlord-detail.png   # copy of warlord-v3-256.png
```

Do not overwrite `docs/avatar/assets/lpc/tiers/warlord.png`.

## Layer stack and z-order

Composite in this order, lowest first:

1. `10-cape-bg.png` — cape behind the body
2. `00-body.png` — locked LPC male body
3. `25-greaves.png`
4. `26-boots.png`
5. `21-cuirass.png`
6. `22-pauldrons.png`
7. `23-gauntlets.png`
8. `24-belt-tassets.png`
9. `12-mantle.png`
10. `11-cape-fg.png` — front/shoulder cape pieces, if needed
11. `20-gorget.png`
12. `01-head.png` — locked LPC head
13. `30-shield.png`
14. `02-hair.png` — locked LPC hair, on top of the mantle/shield edge
15. `31-sword.png` — held in front of the right hand

The head and hair must draw after the gorget/mantle so the face is never covered.
The hair draws after the shield so the shield edge cannot cover the hair.

## Art direction and pixel rules

Use a pixel-grid or palette-indexed layer build, not large vector polygons. The
v2 failure came from flat rectangles, heavy uniform fills, and single-pixel black
outlines around every shape.

Author every layer as a 64x64 indexed PNG or a 64-row character matrix. Do not
scale vector shapes into a layer. No flat fill may exceed roughly 8x8 pixels
without a panel line or shade break. Use 2-3px pixel clusters, not single-pixel
noise.

### Palette

Use the skill's named ramps, limited to the following anchors:

- Gold: `#291821`, `#794118`, `#a26118`, `#d19529`, `#efcd8c`, `#fcf6cb`
- Steel: `#1b192b`, `#484152`, `#726b7e`, `#867e7f`, `#a8b3b8`, `#e3e7d3`
- Red cape: `#1a1213`, `#591515`, `#7b2008`, `#95381c`, `#b54936`
- Leather: `#1a1213`, `#40361d`, `#61482c`, `#75502d`, `#946b44`, `#ad844f`
- Skin, head, and hair: exact LPC pixels; do not recolor.

Use 3-4 shades per material. Light comes from the top-left. Add a 1px highlight
on top/left edges and a 1px shadow on bottom/right edges. Outlines are 1px dark
on the outer silhouette and major overlaps; interior edges use a darker material
shade, not black. No anti-aliasing, gradients, soft shadows, or noise. Use
dithering sparingly for steel/cloth texture.

### Category briefs

- **Cape**: long red cape behind the body, visible at both sides and below the
  knees. Gold hem, 2-3 fold lines, no front-torso coverage. Leave 2px canvas
  margin.
- **Mantle**: red shoulder mantle with a gold edge over the pauldrons. Head/hair
  covers the center. Visible red/gold on both shoulders.
- **Gorget**: steel/gold neck guard under the chin, visible between head and
  cuirass. Optional small red gem.
- **Cuirass**: fitted gilded plate over the torso. Gold trim, central emblem,
  panel lines, rivets. Do not cover the face; the head draws on top.
- **Pauldrons**: layered steel plates with gold rims. Broad but not wider than the
  LPC Warlord silhouette. Top-left highlight, bottom-right shadow.
- **Gauntlets**: gold/steel bracers aligned to the LPC hands. The shield and sword
  grips must meet the existing hand positions.
- **Belt/tassets**: gold belt with a red gem and short tapered fauld/tassets. No
  large rectangular skirt.
- **Greaves/boots**: tapered steel greaves, gold knee plates and toe caps. Follow
  the LPC leg silhouette; feet stay on the LPC baseline.
- **Shield**: medium heater shield on the left, roughly 15-16px wide by 18-20px
  tall. Gold rim, red field, gold cross, central boss. Covers the left forearm,
  not the cuirass center.
- **Sword**: gold/gilded arming sword in the right hand, angled up/outward. 3px
  blade with a 1px highlight and dark outline; gold crossguard, leather grip, gold
  pommel with red gem. No clipping through the shield or legs.

## Implementation steps

### 1. Set up the workspace

- Create `docs/avatar/experiments/warlord-v3/` and the subfolders.
- Copy the LPC body, head, and hair frame to `reference/body-64.png`,
  `head-64.png`, and `hair-64.png`.
- Create `reference/landmark-overlay.png`: the body/head/hair at 64x64 plus lines
  for shoulder, waist, hip, knee, ankle, and hand anchors. Render an 8x preview.
- Record the exact anchor coordinates in `README.md`.
- Create `palette.json` and a deterministic `compose.py` skeleton that composites
  the layer list above.

### 2. Silhouette gate

- Draw every gear category in one flat dark silhouette over the body. No color or
  detail.
- Check at 64x64, 128px card size, and 8x zoom.
- Gate 1: if the silhouette is blocky, wider than the LPC Warlord, or misaligned
  with the shoulders/hands/feet, revise before adding color. Pause for user
  review of `previews/silhouette-64.png`, `silhouette-8x.png`, and `card-128.png`.
  Do not proceed to detail until the silhouette is approved.

### 3. Base armor layers

- Build `greaves`, `boots`, `cuirass`, `pauldrons`, `gauntlets`, and
  `belt-tassets` as separate 64x64 PNGs.
- Review each layer in isolation at 8x, then composite at 64/128.
- Gate 2: the armor must read as fitted plate, not stacked rectangles. The
  tassets/greaves must taper with the body.

### 4. Cape, mantle, and gorget

- Build `cape-bg`, `cape-fg` if needed, `mantle`, and `gorget`.
- Check that the cape is visible from the front at the sides/legs, the mantle is
  visible on both shoulders, and the gorget does not cover the chin.
- Gate 3: head/hair overlay must leave the face fully readable.

### 5. Shield and sword

- Build the heater shield and arming sword as separate layers.
- Align the shield to the left hand/forearm and the sword grip to the right hand.
- Check for clipping through the body, shield, cape, or legs.
- Gate 4: both weapons must read at 128px and at 64x64.

### 6. Composite and polish

- Composite in the z-order above.
- Add final outline/highlight/shadow polish without flattening the material
  separation.
- Export `output/warlord-v3-64.png` and a 4x `output/warlord-v3-256.png`.
- Create `previews/comparison.png` with the LPC Warlord, v2, and v3 side by side.
- Gate 5: compare against the LPC and v2 sprites. If v3 is not clearly better,
  stop and report before touching the page. Pause for user review of
  `previews/comparison.png` before integration.

## Page integration (card only)

Update `docs/avatar/v3.html`:

1. Add an `image` field to the Warlord tier:
   `image: "assets/lpc/tiers/warlord-detail.png"`.
2. In `setupLineage`, use `tier.image || ("assets/lpc/tiers/" + tier.key + ".png")`
   for the `<img class="tier-sprite">` source.
3. Remove the `idle-showcase` HTML block (the Warlord 180-degree turntable).
4. Remove the `.idle-showcase`, `.idle-copy`, `.idle-stage`, `.idle-badge`, and
   related media-query CSS.
5. Update copy so it does not claim the Warlord is an LPC composite:
   - Title: use `v3 — LPC + Warlord build`.
   - Lead: first five tiers are LPC composites; the Warlord is a bespoke 64x64
     category-layer build over the same LPC body, face, and hair.
   - “Locked identity” and “Tiered gear” cards: call out the Warlord as a custom
     layer build with gilded plate, gorget, pauldrons, tassets, greaves, heater
     shield, gold arming sword, and red cape.
   - Progression callout: note that the Warlord is a bespoke detail build, not an
     LPC composite.
6. Update the meta description and footer credits. The LPC body/head/hair still
   need LPC attribution; the Warlord gear layers are an original bespoke build.
7. Remove the page reference to `assets/lpc/tiers/warlord-idle.gif`. Keep the GIF
   asset as an unreferenced historical source; do not delete it in this pass. The
   page must not request it.
8. Copy `output/warlord-v3-256.png` to
   `docs/avatar/assets/lpc/tiers/warlord-detail.png`.

## Validation

- Run `npm run lint` and `npm run typecheck`.
- Run the compositor twice and compare SHA-256 hashes of the 64x64 and 256x256
  outputs; the build must be deterministic.
- Load the page in Playwright and confirm:
  - no console errors;
  - all images load (`complete && naturalWidth > 0`);
  - six tier cards render;
  - the Warlord card source ends with `warlord-detail.png`;
  - no request for `warlord-idle.gif`;
  - no `.idle-showcase` element remains.
- Visual checks:
  - head/hair/body are pixel-identical to the LPC base above the shoulders;
  - shoulders, hands, waist, knees, and feet align to the LPC anchors;
  - no gear covers the face or floats off the body;
  - the shield and sword do not clip through each other, the body, cape, or legs;
  - the Warlord reads at 64x64, 128px, and 8x without flat blocky shapes;
  - each material has at least three readable shades;
  - the Warlord is visibly better than v2.
- Check the page copy and changelog for stale LPC-only or turntable claims.

## Changelog

Update `CHANGELOG.md` under `[Unreleased]`:

- Replace the obsolete Warlord idle-turntable bullet with a card-only Warlord
  entry.
- Add a Changed entry describing the bespoke 64x64 category-layer rebuild.
- Note that the LPC Warlord turntable was removed from the page.
- Keep the standard Keep a Changelog headings and order.

## Risks and fallback

- Hand-authored detail may still not match the reference sheet. Gate 1 and Gate 5
  are stop points; do not integrate a sprite that is not clearly better than v2.
- The Warlord will not match the five LPC tiers exactly. The page copy must label
  it as a bespoke detail build.
- Removing the turntable loses the 180-degree view. This is accepted.
- Missing `style-reference.png` or LPC assets is a hard stop.
- Do not switch to image-agent generation without explicit user approval.

## Out of scope

- Rebuilding any tier other than Warlord.
- Custom front/right/back/left turnaround views.
- Changing the LPC body, head, hair, face, or front pose.
- Changing the pair matrix or the other five LPC tier sprites.
- Image-agent generation or external asset-pack sourcing.
