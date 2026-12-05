#!/usr/bin/env python3
"""Deterministic 64x64 Warlord category-layer compositor.

Layer stack (lowest first):
  10-cape-bg, 00-body, 25-greaves, 26-boots, 21-cuirass, 22-pauldrons,
  23-gauntlets, 24-belt-tassets, 12-mantle, 11-cape-fg, 20-gorget,
  01-head, 30-shield, 02-hair, 31-sword

The body, head, and hair are the locked LPC walk frame row 2, column 0.
All gear is authored here at native 64x64. No vector scaling, no randomness.
"""

import argparse
import os
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[3]
TILES = PROJECT / "docs" / "avatar" / "assets" / "lpc" / "tiers"

# ---------------------------------------------------------------- palette ---
GOLD = ["#fcf6cb", "#efcd8c", "#d19529", "#a26118", "#794118", "#291821"]
STEEL = ["#e3e7d3", "#a8b3b8", "#867e7f", "#726b7e", "#484152", "#1b192b"]
RED = ["#b54936", "#95381c", "#7b2008", "#591515", "#2a0d0d", "#1a1213"]
LEATHER = ["#ad844f", "#946b44", "#75502d", "#61482c", "#40361d", "#1a1213"]
DARK = "#1a1213"
SKIN = "#f9d5ba"


def rgba(hex_color):
    h = hex_color.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def ramp(colors):
    return [rgba(c) for c in colors]


GOLD_R = ramp(GOLD)
STEEL_R = ramp(STEEL)
RED_R = ramp(RED)
LEATHER_R = ramp(LEATHER)
DARK_C = rgba(DARK)


# ----------------------------------------------------------------- canvas ---
class Layer:
    def __init__(self):
        self.img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))

    def put(self, x, y, color):
        if 0 <= x < 64 and 0 <= y < 64:
            self.img.putpixel((x, y), color)

    def spans(self, spans, colors, outline=True, hi=0, base=2, lo=3, out=None):
        """Fill tapered row spans, rim-light top/left, shade bottom/right."""
        mask = set()
        for y, x0, x1 in spans:
            for x in range(x0, x1 + 1):
                mask.add((x, y))
        for x, y in mask:
            top = (x, y - 1) in mask
            left = (x - 1, y) in mask
            bottom = (x, y + 1) in mask
            right = (x + 1, y) in mask
            if not top or not left:
                c = colors[hi]
            elif not bottom or not right:
                c = colors[lo]
            else:
                c = colors[base]
            self.put(x, y, c)
        if outline:
            oi = len(colors) - 1 if out is None else out
            for x, y in list(mask):
                for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
                    nx, ny = x + dx, y + dy
                    if (nx, ny) not in mask:
                        self.put(nx, ny, colors[oi])
        return mask

    def facet(self, spans, colors, stops=(0.34, 0.68), shades=(1, 2, 4)):
        """Band interior pixels light->base->dark along a top-left light axis."""
        mask = set()
        xs, ys = [], []
        for y, x0, x1 in spans:
            for x in range(x0, x1 + 1):
                mask.add((x, y))
                xs.append(x)
                ys.append(y)
        if not mask:
            return
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        for x, y in mask:
            if all((x + dx, y + dy) in mask for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))):
                rx = (x - minx) / (maxx - minx) if maxx > minx else 0.0
                ry = (y - miny) / (maxy - miny) if maxy > miny else 0.0
                t = 0.6 * rx + 0.4 * ry
                if t < stops[0]:
                    c = colors[shades[0]]
                elif t < stops[1]:
                    c = colors[shades[1]]
                else:
                    c = colors[shades[2]]
                self.put(x, y, c)

    def hline(self, x0, x1, y, color):
        for x in range(x0, x1 + 1):
            self.put(x, y, color)

    def vline(self, x, y0, y1, color):
        for y in range(y0, y1 + 1):
            self.put(x, y, color)

    def dot(self, x, y, color):
        self.put(x, y, color)

    def save(self, path):
        self.img.save(path)


def mirror_spans(spans):
    return [(y, 63 - x1, 63 - x0) for (y, x0, x1) in spans]


# ---------------------------------------------------------------- layers ----
def cape_bg():
    L = Layer()
    spans = [
        (33, 22, 41), (34, 21, 42), (35, 19, 44), (36, 18, 45),
        (37, 17, 46), (38, 17, 46), (39, 16, 47), (40, 16, 47),
        (41, 16, 47), (42, 16, 47), (43, 16, 47), (44, 16, 47),
        (45, 16, 47), (46, 16, 47), (47, 16, 47), (48, 16, 47),
        (49, 16, 47), (50, 16, 47), (51, 16, 47), (52, 16, 47),
        (53, 16, 28), (53, 35, 47), (54, 16, 28), (54, 35, 47),
        (55, 16, 28), (55, 35, 46), (56, 17, 28), (56, 35, 46),
        (57, 17, 27), (57, 36, 46), (58, 17, 27), (58, 36, 46),
        (59, 18, 26), (59, 37, 45), (60, 18, 26), (60, 37, 45),
    ]
    L.spans(spans, RED_R)
    L.facet(spans, RED_R, shades=(0, 1, 3))
    # gold hem across the visible bottom, legs cover the centre
    L.hline(18, 26, 59, GOLD_R[1])
    L.hline(18, 26, 60, GOLD_R[3])
    L.hline(37, 45, 59, GOLD_R[1])
    L.hline(37, 45, 60, GOLD_R[3])
    # vertical fold lines on the exposed flanks
    for x in (18, 21, 43, 45):
        L.vline(x, 38, 58, RED_R[3])
    for x in (17, 20, 44, 46):
        L.vline(x, 42, 56, RED_R[0])
    L.vline(19, 40, 57, RED_R[4])
    L.vline(44, 40, 57, RED_R[4])
    return L.img


def mantle():
    L = Layer()
    left = [
        (33, 19, 27), (34, 17, 28), (35, 16, 29), (36, 16, 29),
        (37, 16, 28), (38, 17, 27), (39, 18, 26),
    ]
    L.spans(left, RED_R)
    L.spans(mirror_spans(left), RED_R)
    L.facet(left + mirror_spans(left), RED_R, shades=(0, 1, 3))
    # gold edge along the bottom of each mantle wing
    L.hline(18, 26, 39, GOLD_R[2])
    L.hline(37, 45, 39, GOLD_R[2])
    L.hline(18, 26, 38, GOLD_R[1])
    L.hline(37, 45, 38, GOLD_R[1])
    L.hline(19, 25, 37, GOLD_R[0])
    L.hline(38, 44, 37, GOLD_R[0])
    # folds
    for x in (18, 22, 41, 45):
        L.vline(x, 33, 37, RED_R[3])
    L.vline(17, 35, 38, RED_R[0])
    L.vline(46, 35, 38, RED_R[0])
    return L.img


def gorget():
    L = Layer()
    spans = [(34, 28, 36), (35, 27, 37), (36, 26, 38), (37, 26, 38), (38, 27, 37)]
    L.spans(spans, STEEL_R)
    L.hline(28, 36, 34, GOLD_R[1])
    L.hline(27, 37, 35, GOLD_R[2])
    L.dot(32, 37, RED_R[0])
    L.dot(31, 37, GOLD_R[1])
    L.dot(33, 37, GOLD_R[1])
    return L.img


def cuirass():
    L = Layer()
    spans = [
        (37, 25, 39), (38, 23, 41), (39, 22, 42), (40, 21, 43),
        (41, 21, 43), (42, 22, 42), (43, 22, 42), (44, 23, 41),
        (45, 23, 41), (46, 23, 41), (47, 24, 40), (48, 24, 40),
        (49, 25, 39), (50, 26, 38),
    ]
    L.spans(spans, STEEL_R)
    L.facet(spans, STEEL_R, shades=(1, 2, 4))
    # central gilded breastplate over the steel sides
    plate = [
        (39, 27, 37), (40, 26, 38), (41, 26, 38), (42, 26, 38),
        (43, 27, 37), (44, 27, 37), (45, 28, 36), (46, 28, 36),
        (47, 29, 35), (48, 29, 35),
    ]
    L.spans(plate, GOLD_R)
    L.facet(plate, GOLD_R, shades=(1, 2, 4))
    # gold collar and lower trim
    L.hline(25, 39, 37, GOLD_R[1])
    L.hline(26, 38, 50, GOLD_R[3])
    L.hline(25, 39, 49, GOLD_R[2])
    # central ridge and chest gem
    L.vline(31, 40, 47, GOLD_R[4])
    L.dot(31, 41, GOLD_R[0])
    L.dot(32, 41, GOLD_R[0])
    L.dot(31, 42, RED_R[0])
    L.dot(32, 42, RED_R[2])
    L.dot(31, 43, GOLD_R[4])
    L.dot(32, 43, GOLD_R[4])
    # pectoral / abdominal panel breaks on the gold plate
    L.hline(28, 36, 44, GOLD_R[4])
    L.hline(29, 35, 45, GOLD_R[3])
    L.vline(28, 40, 43, GOLD_R[3])
    L.vline(35, 40, 43, GOLD_R[3])
    # steel side panel lines and rivets
    L.vline(24, 40, 45, STEEL_R[4])
    L.vline(39, 40, 45, STEEL_R[4])
    L.hline(22, 25, 44, STEEL_R[4])
    L.hline(38, 41, 44, STEEL_R[4])
    for x, y in ((23, 39), (41, 39), (24, 47), (40, 47)):
        L.dot(x, y, GOLD_R[1])
    # side gilding
    L.vline(22, 40, 43, GOLD_R[3])
    L.vline(41, 40, 43, GOLD_R[3])
    return L.img


def pauldrons():
    L = Layer()
    left = [
        (34, 17, 23), (35, 16, 24), (36, 16, 25), (37, 16, 25),
        (38, 17, 25), (39, 17, 24), (40, 17, 24), (41, 18, 23),
        (42, 19, 23), (43, 20, 22), (44, 20, 21),
    ]
    L.spans(left, STEEL_R)
    L.spans(mirror_spans(left), STEEL_R)
    L.facet(left + mirror_spans(left), STEEL_R, shades=(1, 2, 4))
    # gold rims: upper lame break and lower lame edge
    L.hline(18, 23, 41, GOLD_R[2])
    L.hline(40, 45, 41, GOLD_R[2])
    L.hline(20, 21, 44, GOLD_R[2])
    L.hline(42, 43, 44, GOLD_R[2])
    L.hline(17, 24, 40, GOLD_R[1])
    L.hline(39, 46, 40, GOLD_R[1])
    # rivets
    L.dot(18, 36, GOLD_R[1])
    L.dot(45, 36, GOLD_R[1])
    L.dot(16, 38, GOLD_R[3])
    L.dot(47, 38, GOLD_R[3])
    return L.img


def gauntlets():
    L = Layer()
    left = [
        (45, 16, 22), (46, 17, 22), (47, 17, 22), (48, 17, 21),
        (49, 18, 21), (50, 18, 21),
    ]
    L.spans(left, GOLD_R)
    L.spans(mirror_spans(left), GOLD_R)
    # steel knuckle band
    L.hline(17, 22, 47, STEEL_R[1])
    L.hline(17, 22, 48, STEEL_R[3])
    L.hline(41, 46, 47, STEEL_R[1])
    L.hline(41, 46, 48, STEEL_R[3])
    # leather cuff
    L.hline(17, 22, 45, LEATHER_R[2])
    L.hline(41, 46, 45, LEATHER_R[2])
    L.hline(18, 21, 50, GOLD_R[3])
    L.hline(42, 45, 50, GOLD_R[3])
    return L.img


def belt_tassets():
    L = Layer()
    belt_spans = [(49, 24, 40), (50, 24, 40), (51, 24, 40)]
    L.spans(belt_spans, GOLD_R)
    L.facet(belt_spans, GOLD_R, shades=(1, 2, 3))
    # red gem with dark bezel
    L.hline(31, 32, 49, GOLD_R[0])
    L.dot(30, 50, DARK_C)
    L.dot(33, 50, DARK_C)
    L.dot(31, 50, RED_R[0])
    L.dot(32, 50, RED_R[2])
    L.dot(31, 51, RED_R[3])
    L.dot(32, 51, RED_R[3])
    # tapered fauld / tassets with 1px gaps between plates
    center = [(52, 29, 35), (53, 30, 34), (54, 30, 34), (55, 31, 33)]
    lside = [(52, 24, 27), (53, 24, 27), (54, 25, 27)]
    rside = mirror_spans(lside)
    L.spans(center, STEEL_R)
    L.spans(lside, STEEL_R)
    L.spans(rside, STEEL_R)
    L.facet(center + lside + rside, STEEL_R, shades=(1, 2, 4))
    L.hline(31, 33, 55, GOLD_R[2])
    L.hline(25, 27, 54, GOLD_R[2])
    L.hline(36, 38, 54, GOLD_R[2])
    for x, y in ((25, 52), (27, 52), (36, 52), (38, 52)):
        L.dot(x, y, GOLD_R[1])
    return L.img


def greaves():
    L = Layer()
    left = [
        (54, 21, 29), (55, 21, 29), (56, 22, 29), (57, 22, 29),
        (58, 23, 29), (59, 23, 28),
    ]
    L.spans(left, STEEL_R)
    L.spans(mirror_spans(left), STEEL_R)
    L.facet(left + mirror_spans(left), STEEL_R, shades=(1, 2, 4))
    # gold knee plates
    L.hline(22, 28, 54, GOLD_R[2])
    L.hline(22, 28, 55, GOLD_R[3])
    L.hline(35, 41, 54, GOLD_R[2])
    L.hline(35, 41, 55, GOLD_R[3])
    # shin ridge
    L.vline(25, 56, 59, STEEL_R[0])
    L.vline(38, 56, 59, STEEL_R[0])
    L.vline(27, 56, 59, STEEL_R[4])
    L.vline(36, 56, 59, STEEL_R[4])
    return L.img


def boots():
    L = Layer()
    left = [(59, 20, 29), (60, 19, 30), (61, 19, 30)]
    L.spans(left, STEEL_R)
    L.spans(mirror_spans(left), STEEL_R)
    L.facet(left + mirror_spans(left), STEEL_R, shades=(1, 2, 4))
    # gold toe caps and sole trim
    L.hline(19, 22, 60, GOLD_R[1])
    L.hline(19, 22, 61, GOLD_R[2])
    L.hline(41, 44, 60, GOLD_R[1])
    L.hline(41, 44, 61, GOLD_R[2])
    L.hline(25, 27, 61, STEEL_R[4])
    L.hline(36, 38, 61, STEEL_R[4])
    return L.img


def shield():
    L = Layer()
    spans = [
        (37, 20, 26), (38, 18, 28), (39, 17, 29), (40, 16, 30),
        (41, 16, 30), (42, 16, 30), (43, 16, 29), (44, 17, 29),
        (45, 17, 28), (46, 17, 28), (47, 18, 27), (48, 18, 27),
        (49, 19, 26), (50, 19, 26), (51, 20, 25), (52, 20, 25),
        (53, 21, 24), (54, 21, 24), (55, 23, 23),
    ]
    L.spans(spans, GOLD_R)
    # inset red field
    field = [(y, x0 + 2, x1 - 2) for (y, x0, x1) in spans if x1 - x0 >= 4]
    field = [(y, x0, x1) for (y, x0, x1) in field if x0 <= x1]
    L.spans(field, RED_R, outline=False)
    L.facet(field, RED_R, shades=(0, 1, 3))
    # gold cross, inset in the field
    L.vline(23, 40, 52, GOLD_R[2])
    L.hline(19, 27, 46, GOLD_R[2])
    L.vline(22, 40, 52, GOLD_R[1])
    L.hline(19, 27, 45, GOLD_R[1])
    # central boss with red gem
    for y in range(44, 48):
        for x in range(22, 25):
            L.put(x, y, GOLD_R[1])
    L.put(23, 45, RED_R[0])
    L.put(23, 46, RED_R[2])
    # rim rivets
    for x, y in ((17, 40), (29, 40), (20, 48), (26, 48), (23, 53)):
        L.dot(x, y, GOLD_R[0])
    return L.img


def sword():
    L = Layer()
    # blade: diagonal steel blade, up and outward from the right hand
    blade = [
        (45, 43, 45), (44, 44, 46), (43, 44, 46), (42, 45, 47),
        (41, 45, 47), (40, 46, 48), (39, 46, 48), (38, 47, 49),
        (37, 47, 49), (36, 48, 50), (35, 48, 50), (34, 49, 51),
        (33, 49, 51), (32, 50, 52), (31, 50, 52), (30, 51, 53),
        (29, 51, 53), (28, 52, 53), (27, 52, 53),
    ]
    L.spans(blade, STEEL_R)
    # bright edge and gold fuller
    for y, x0, x1 in blade:
        L.put(x0, y, STEEL_R[0])
        if x1 - x0 >= 2:
            L.put(x0 + 1, y, GOLD_R[2])
    # gold crossguard with flared ends (solid gold, not rim-lit)
    for x in range(41, 50):
        L.put(x, 46, GOLD_R[2])
    L.hline(41, 49, 47, GOLD_R[3])
    for x, y in ((41, 45), (49, 45), (41, 47), (49, 47)):
        L.put(x, y, GOLD_R[3])
    L.put(41, 46, GOLD_R[0])
    L.put(49, 46, GOLD_R[0])
    L.put(45, 46, GOLD_R[1])
    L.put(46, 46, GOLD_R[1])
    # leather grip
    grip = [(48, 43, 46), (49, 43, 45), (50, 42, 44), (51, 42, 43)]
    for y, x0, x1 in grip:
        for x in range(x0, x1 + 1):
            L.put(x, y, LEATHER_R[2])
    L.put(43, 48, LEATHER_R[1])
    L.put(42, 50, LEATHER_R[1])
    L.put(46, 48, LEATHER_R[3])
    L.put(45, 49, LEATHER_R[3])
    # gold pommel with red gem
    for x, y in ((41, 52), (42, 52), (41, 53), (42, 53)):
        L.put(x, y, GOLD_R[2])
    L.put(41, 52, RED_R[0])
    L.put(42, 52, GOLD_R[1])
    L.put(42, 53, GOLD_R[3])
    return L.img


def cape_fg():
    # Present as an explicit empty layer so the documented stack is complete.
    return Layer().img


GEAR = {
    "10-cape-bg": cape_bg,
    "11-cape-fg": cape_fg,
    "12-mantle": mantle,
    "20-gorget": gorget,
    "21-cuirass": cuirass,
    "22-pauldrons": pauldrons,
    "23-gauntlets": gauntlets,
    "24-belt-tassets": belt_tassets,
    "25-greaves": greaves,
    "26-boots": boots,
    "30-shield": shield,
    "31-sword": sword,
}

ORDER = [
    "10-cape-bg", "00-body", "25-greaves", "26-boots", "21-cuirass",
    "22-pauldrons", "23-gauntlets", "24-belt-tassets", "12-mantle",
    "11-cape-fg", "20-gorget", "01-head", "30-shield", "02-hair", "31-sword",
]


# ------------------------------------------------------------------ build ---
def load_base(assets):
    def frame(rel):
        im = Image.open(os.path.join(assets, rel)).convert("RGBA")
        return im.crop((0, 2 * 64, 64, 3 * 64))

    return {
        "00-body": frame("body/bodies/male/walk.png"),
        "01-head": frame("head/heads/human/male/walk.png"),
        "02-hair": frame("hair/long/adult/walk.png"),
    }


def flat_silhouette(img):
    out = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for y in range(64):
        for x in range(64):
            if img.getpixel((x, y))[3] > 0:
                out.putpixel((x, y), STEEL_R[5])
    return out


def landmark_overlay(base):
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for name in ("00-body", "01-head", "02-hair"):
        img.alpha_composite(base[name])
    d = ImageDraw.Draw(img)
    marks = [
        (35, (0, 255, 255, 255)),   # shoulder
        (49, (255, 220, 0, 255)),   # waist
        (51, (0, 255, 120, 255)),   # hip
        (55, (255, 0, 220, 255)),   # knee
        (59, (255, 140, 0, 255)),   # ankle
    ]
    for y, color in marks:
        d.line([(2, y), (61, y)], fill=color)
    for x, y in ((19, 47), (45, 47)):
        d.rectangle([x - 1, y - 1, x + 1, y + 1], outline=(255, 40, 40, 255))
    d.line([(31, 2), (31, 61)], fill=(255, 255, 255, 90))
    return img


def make_previews(composite, silhouette, base, out_dir):
    pv = out_dir
    composite.resize((512, 512), Image.NEAREST).save(pv / "composite-8x.png")
    composite.save(pv / "composite-64.png")
    silhouette.resize((512, 512), Image.NEAREST).save(pv / "silhouette-8x.png")
    silhouette.save(pv / "silhouette-64.png")
    composite.resize((128, 128), Image.NEAREST).save(pv / "card-128.png")
    landmark_overlay(base).resize((512, 512), Image.NEAREST).save(
        pv / "landmark-overlay-8x.png"
    )
    landmark_overlay(base).save(pv / "landmark-overlay-64.png")


def make_comparison(comp64, out_path):
    lpc = Image.open(TILES / "warlord.png").convert("RGBA").resize((256, 256), Image.NEAREST)
    v2 = Image.open(TILES / "warlord-detail-draft.png").convert("RGBA").resize(
        (256, 256), Image.NEAREST
    )
    v3 = comp64.resize((256, 256), Image.NEAREST)
    W, H = 900, 330
    canvas = Image.new("RGBA", (W, H), (10, 16, 36, 255))
    canvas.alpha_composite(lpc, (30, 56))
    canvas.alpha_composite(v2, (322, 56))
    canvas.alpha_composite(v3, (614, 56))
    d = ImageDraw.Draw(canvas)
    d.text((30, 24), "LPC Warlord", fill=(230, 235, 245, 255))
    d.text((322, 24), "v2 (rejected)", fill=(230, 235, 245, 255))
    d.text((614, 24), "v3 bespoke layers", fill=(230, 235, 245, 255))
    canvas.convert("RGB").save(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--assets", default=os.environ.get("LPC_ASSETS",
                    "/tmp/kilo/lpc-repo/spritesheets"))
    ap.add_argument("--out", default=str(HERE))
    args = ap.parse_args()

    out = Path(args.out)
    for sub in ("reference", "layers", "previews", "output"):
        (out / sub).mkdir(parents=True, exist_ok=True)

    base = load_base(args.assets)
    layers = dict(base)
    for name, fn in GEAR.items():
        layers[name] = fn()

    # reference crops
    for name, fn in (("body", "00-body"), ("head", "01-head"), ("hair", "02-hair")):
        layers[fn].save(out / "reference" / ("%s-64.png" % name))
    landmark_overlay(base).save(out / "reference" / "landmark-overlay.png")

    # individual layers
    for name in ORDER:
        if name in layers:
            layers[name].save(out / "layers" / (name + ".png"))

    composite = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for name in ORDER:
        if name in layers:
            composite.alpha_composite(layers[name])

    silhouette = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for name in ("00-body", "01-head", "02-hair"):
        silhouette.alpha_composite(flat_silhouette(layers[name]))
    for name, fn in GEAR.items():
        silhouette.alpha_composite(flat_silhouette(layers[name]))

    composite.save(out / "output" / "warlord-v3-64.png")
    composite.resize((256, 256), Image.NEAREST).save(out / "output" / "warlord-v3-256.png")
    make_previews(composite, silhouette, base, out / "previews")
    make_comparison(composite, out / "previews" / "comparison.png")
    print("built", out)


if __name__ == "__main__":
    sys.exit(main())
