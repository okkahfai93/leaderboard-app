#!/usr/bin/env python3
import argparse
from pathlib import Path

from PIL import Image

TUNIC_SOURCE = [(255, 255, 255), (229, 230, 199), (196, 181, 159), (77, 74, 93)]
TUNIC = dict(zip(TUNIC_SOURCE, [(253, 245, 204), (244, 215, 160), (224, 156, 76), (42, 23, 34)]))

TRIM_SOURCE = [
    (255, 255, 255),
    (196, 181, 159),
    (134, 126, 127),
    (114, 107, 126),
    (77, 74, 93),
    (46, 37, 51),
]
IRON = [(148, 128, 129), (111, 101, 99), (82, 65, 74), (57, 43, 52), (37, 32, 37), (0, 0, 0)]
STEEL = [(227, 231, 211), (168, 179, 184), (134, 126, 127), (114, 107, 126), (72, 65, 82), (27, 25, 43)]
SILVER = [(235, 237, 235), (225, 243, 244), (168, 179, 184), (107, 117, 136), (74, 76, 96), (24, 32, 57)]
GOLD = [(252, 246, 203), (239, 205, 140), (209, 149, 41), (162, 97, 24), (121, 65, 24), (41, 24, 33)]

IRON_TRIM = dict(zip(TRIM_SOURCE, IRON))
STEEL_TRIM = dict(zip(TRIM_SOURCE, STEEL))
SILVER_TRIM = dict(zip(TRIM_SOURCE, SILVER))
GOLD_TRIM = dict(zip(TRIM_SOURCE, GOLD))

CROSS_SOURCE = [(255, 255, 255), (229, 230, 199), (196, 181, 159), (149, 128, 128)]
SILVER_CROSS = dict(zip(CROSS_SOURCE, SILVER[:4]))
GOLD_CROSS = dict(zip(CROSS_SOURCE, GOLD[:4]))

CAPE_SOURCE = [
    (255, 255, 255),
    (229, 230, 199),
    (196, 181, 159),
    (149, 128, 128),
    (77, 74, 93),
    (40, 24, 32),
]
CAPE_RED = dict(zip(CAPE_SOURCE, [(181, 73, 54), (181, 73, 54), (149, 56, 28), (123, 32, 8), (89, 21, 21), (26, 18, 19)]))

CAPE_TRIM_SOURCE = [(153, 110, 74), (116, 75, 48), (98, 53, 28), (75, 43, 19), (29, 19, 30)]
CAPE_GOLD = dict(zip(CAPE_TRIM_SOURCE, GOLD[:5]))

MANTAL_SOURCE = [(229, 230, 199), (196, 181, 159), (149, 128, 128), (40, 24, 32)]
MANTAL_GOLD = dict(zip(MANTAL_SOURCE, [(252, 246, 203), (181, 73, 54), (89, 21, 21), (26, 18, 19)]))

IDENTITY = [
    "body/bodies/male/walk.png",
    "head/heads/human/male/walk.png",
    "hair/long/adult/walk.png",
]

CLOTH_BASE = IDENTITY + [
    "legs/pants/male/walk.png",
]


def arming_sword(material):
    return [
        f"weapon/sword/arming/universal/bg/walk/{material}.png",
        f"weapon/sword/arming/universal/fg/walk/{material}.png",
    ]


def heater_shield(trim=None, pattern=None):
    layers = [
        "shield/heater/revised/wood/bg/walk.png",
        "shield/heater/revised/wood/fg/walk.png",
    ]
    if pattern:
        layers += [
            ("shield/heater/revised/pattern/cross/bg/walk.png", pattern),
            ("shield/heater/revised/pattern/cross/fg/walk.png", pattern),
        ]
    if trim:
        layers += [
            ("shield/heater/revised/trim/bg/walk.png", trim),
            ("shield/heater/revised/trim/fg/walk.png", trim),
        ]
    return layers


TIERS = {
    "recruit": CLOTH_BASE + [
        "feet/sandals/male/walk.png",
        ("torso/clothes/longsleeve/longsleeve/male/walk.png", TUNIC),
    ] + arming_sword("ceramic"),
    "trooper": CLOTH_BASE + [
        "feet/boots/basic/male/walk.png",
        "torso/armour/leather/male/walk.png",
        "shoulders/epaulets/male/walk.png",
    ] + arming_sword("bronze") + heater_shield(),
    "specialist": CLOTH_BASE + [
        "feet/boots/basic/male/walk.png",
        "torso/armour/leather/male/walk.png",
        "shoulders/bauldron/male/walk.png",
    ] + arming_sword("iron") + heater_shield(IRON_TRIM),
    "sergeant": CLOTH_BASE + [
        "feet/boots/revised/male/walk.png",
        "torso/chainmail/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
    ] + arming_sword("steel") + heater_shield(STEEL_TRIM),
    "captain": IDENTITY + [
        "legs/armour/plate/male/walk.png",
        "feet/armour/plate/male/walk.png",
        "torso/armour/plate/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
    ] + arming_sword("silver") + heater_shield(SILVER_TRIM, SILVER_CROSS),
    "warlord": IDENTITY + [
        "legs/armour/plate/male/walk.png",
        "feet/armour/plate/male/walk.png",
        "torso/armour/legion/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
        ("shoulders/mantal/male/walk.png", MANTAL_GOLD),
    ] + arming_sword("gold") + heater_shield(GOLD_TRIM, GOLD_CROSS) + [
        ("cape/solid/bg/walk.png", CAPE_RED),
        ("cape/solid/fg/walk.png", CAPE_RED),
        ("cape/trim/walk.png", CAPE_GOLD),
        "neck/capeclip/male/walk/white.png",
    ],
}


def load_sheet(assets, relative):
    path = assets / relative
    if not path.is_file():
        raise SystemExit(f"Missing LPC sheet: {path}")
    return Image.open(path).convert("RGBA")


def recolor(image, mapping):
    image = image.copy()
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            if alpha and (red, green, blue) in mapping:
                pixels[x, y] = mapping[(red, green, blue)] + (alpha,)
    return image


def crop_frame(image, row, col, size=64):
    left = col * size
    top = row * size
    return image.crop((left, top, left + size, top + size))


def layer_zpos(relative):
    if relative.startswith("cape/solid/bg/"):
        return 5
    if relative.startswith("shield/heater/revised/wood/bg/"):
        return 2
    if relative.startswith("weapon/sword/arming/universal/bg/"):
        return 9
    if relative.startswith("body/"):
        return 10
    if relative.startswith("feet/"):
        return 15
    if relative.startswith("legs/"):
        return 20
    if relative.startswith("torso/clothes/"):
        return 35
    if relative.startswith("torso/armour/"):
        return 60
    if relative.startswith("shoulders/mantal/"):
        return 75
    if relative.startswith("shoulders/"):
        return 60
    if relative.startswith("cape/solid/fg/"):
        return 85
    if relative.startswith("cape/trim/"):
        return 90
    if relative.startswith("neck/capeclip/"):
        return 90
    if relative.startswith("head/"):
        return 100
    if relative.startswith("shield/heater/revised/wood/fg/"):
        return 110
    if relative.startswith("shield/heater/revised/pattern/cross/fg/"):
        return 112
    if relative.startswith("shield/heater/revised/trim/fg/"):
        return 115
    if relative.startswith("hair/"):
        return 120
    if relative.startswith("hat/"):
        return 130
    if relative.startswith("weapon/"):
        return 140
    return 100


def compose(layers, assets, row, col, scale):
    canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    ordered = sorted(
        layers,
        key=lambda layer: layer_zpos(layer[0] if isinstance(layer, tuple) else layer),
    )
    for layer in ordered:
        mapping = None
        if isinstance(layer, tuple):
            relative, mapping = layer
        else:
            relative = layer
        sheet = load_sheet(assets, relative)
        if mapping:
            sheet = recolor(sheet, mapping)
        canvas.alpha_composite(crop_frame(sheet, row, col))
    size = 64 * scale
    return canvas.resize((size, size), Image.NEAREST)


def main():
    parser = argparse.ArgumentParser(
        description="Composite a six-tier LPC gear ladder from one locked base."
    )
    parser.add_argument("--assets", required=True, type=Path, help="LPC spritesheets folder.")
    parser.add_argument("--out", required=True, type=Path, help="Output folder for tier PNGs.")
    parser.add_argument("--row", type=int, default=2, help="Frame row. Default: 2.")
    parser.add_argument("--col", type=int, default=0, help="Frame column. Default: 0.")
    parser.add_argument("--scale", type=int, default=4, help="Output multiplier. Default: 4.")
    parser.add_argument("--only", default="", help="Comma-separated tier names to rebuild.")
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    requested = [name.strip() for name in args.only.split(",") if name.strip()]
    names = requested or list(TIERS)

    for name in names:
        if name not in TIERS:
            raise SystemExit(f"Unknown tier: {name}. Choose from: {', '.join(TIERS)}")
        image = compose(TIERS[name], args.assets, args.row, args.col, args.scale)
        target = args.out / f"{name}.png"
        image.save(target)
        print(f"wrote {target}")


if __name__ == "__main__":
    main()
