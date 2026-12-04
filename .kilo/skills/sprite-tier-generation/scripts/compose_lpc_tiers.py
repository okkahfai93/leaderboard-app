#!/usr/bin/env python3
import argparse
from pathlib import Path

from PIL import Image

LINEN = {
    (229, 230, 199): (186, 164, 118),
    (196, 181, 159): (150, 128, 88),
    (77, 74, 93): (92, 72, 50),
    (255, 255, 255): (228, 216, 184),
}

BONE = {
    (159, 152, 153): (205, 190, 148),
    (134, 126, 127): (168, 148, 106),
    (183, 175, 174): (230, 216, 178),
    (126, 112, 104): (150, 128, 90),
    (255, 255, 255): (246, 237, 210),
    (58, 49, 58): (74, 58, 38),
    (43, 28, 29): (58, 42, 28),
    (195, 151, 83): (128, 86, 48),
    (217, 183, 92): (158, 112, 64),
    (174, 118, 75): (112, 72, 42),
    (196, 181, 159): (170, 146, 104),
}

BASE_IDENTITY = [
    "body/bodies/male/walk.png",
    "head/heads/human/male/walk.png",
    "hair/long/adult/walk.png",
]

BASE_CLOTH = BASE_IDENTITY + [
    "legs/pants/male/walk.png",
]

PLATE_IDENTITY = [
    "body/bodies/male/walk.png",
    "head/heads/human/male/walk.png",
    "hair/long/adult/walk.png",
]

TIERS = {
    "recruit": BASE_CLOTH + [
        "feet/sandals/male/walk.png",
        ("torso/clothes/longsleeve/longsleeve/male/walk.png", LINEN),
        ("weapon/sword/longsword/walk/longsword.png", BONE),
    ],
    "trooper": BASE_CLOTH + [
        "feet/boots/basic/male/walk.png",
        "torso/armour/leather/male/walk.png",
        "shoulders/epaulets/male/walk.png",
        "weapon/polearm/spear/background/walk/spear.png",
        "weapon/polearm/spear/foreground/walk/spear.png",
        "shield/round/walk.png",
    ],
    "specialist": BASE_CLOTH + [
        "feet/boots/basic/male/walk.png",
        "torso/armour/leather/male/walk.png",
        "shoulders/bauldron/male/walk.png",
        "weapon/sword/arming/universal/bg/walk/bronze.png",
        "weapon/sword/arming/universal/fg/walk/bronze.png",
        "shield/kite/male/walk/kite_gray.png",
    ],
    "sergeant": BASE_CLOTH + [
        "feet/boots/revised/male/walk.png",
        "torso/chainmail/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
        "weapon/blunt/waraxe/walk/waraxe.png",
        "shield/crusader/bg/walk.png",
        "shield/crusader/fg/walk.png",
    ],
    "captain": PLATE_IDENTITY + [
        "legs/armour/plate/male/walk.png",
        "feet/armour/plate/male/walk.png",
        "torso/armour/plate/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
        "weapon/polearm/halberd/walk/halberd.png",
        "shield/heater/revised/wood/bg/walk.png",
        "shield/heater/revised/wood/fg/walk.png",
        "shield/heater/revised/trim/bg/walk.png",
        "shield/heater/revised/trim/fg/walk.png",
        "hat/formal/tiara/adult/walk.png",
    ],
    "warlord": PLATE_IDENTITY + [
        "legs/armour/plate/male/walk.png",
        "feet/armour/plate/male/walk.png",
        "torso/armour/legion/male/walk.png",
        "shoulders/pauldrons/male/walk.png",
        "weapon/sword/longsword/walk/longsword.png",
        "shield/heater/revised/wood/bg/walk.png",
        "shield/heater/revised/wood/fg/walk.png",
        "shield/heater/revised/pattern/cross/bg/walk.png",
        "shield/heater/revised/pattern/cross/fg/walk.png",
        "shield/heater/revised/trim/bg/walk.png",
        "shield/heater/revised/trim/fg/walk.png",
        "hat/formal/crown/adult/walk.png",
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


def compose(layers, assets, row, col, scale):
    canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for layer in layers:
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
