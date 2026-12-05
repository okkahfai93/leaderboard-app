#!/usr/bin/env python3
import argparse
import sys
from pathlib import Path

from PIL import Image

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from compose_lpc_tiers import TIERS, compose


TURNTABLE = [
    (2, 0),
    (2, 1),
    (3, 0),
    (3, 1),
    (0, 0),
    (0, 1),
    (0, 0),
    (0, 1),
    (3, 1),
    (3, 0),
    (2, 1),
    (2, 0),
]


def idle_layers(layers):
    result = []
    for layer in layers:
        if isinstance(layer, tuple):
            relative, mapping = layer
            result.append(
                (
                    relative.replace("/walk/", "/idle/").replace("/walk.", "/idle."),
                    mapping,
                )
            )
        else:
            result.append(layer.replace("/walk/", "/idle/").replace("/walk.", "/idle."))
    return result


def main():
    parser = argparse.ArgumentParser(
        description="Build a 180-degree idle turntable GIF for one LPC tier."
    )
    parser.add_argument("--assets", required=True, type=Path, help="LPC spritesheets folder.")
    parser.add_argument("--out", required=True, type=Path, help="Output GIF path.")
    parser.add_argument("--tier", default="warlord", help="Tier name. Default: warlord.")
    parser.add_argument("--scale", type=int, default=5, help="Output multiplier. Default: 5.")
    parser.add_argument("--duration", type=int, default=180, help="Frame duration in ms. Default: 180.")
    parser.add_argument("--background", default="0a1024", help="Hex background. Default: 0a1024.")
    args = parser.parse_args()

    if args.tier not in TIERS:
        raise SystemExit(f"Unknown tier: {args.tier}. Choose from: {', '.join(TIERS)}")

    layers = idle_layers(TIERS[args.tier])
    size = 64 * args.scale
    background = tuple(int(args.background[index : index + 2], 16) for index in (0, 2, 4)) + (255,)
    canvas = Image.new("RGBA", (size, size), background)

    frames = []
    for row, col in TURNTABLE:
        frame = compose(layers, args.assets, row, col, args.scale)
        frames.append(Image.alpha_composite(canvas, frame).convert("RGB"))

    args.out.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        args.out,
        save_all=True,
        append_images=frames[1:],
        duration=args.duration,
        loop=0,
        disposal=2,
        optimize=False,
    )
    print(f"wrote {args.out} ({len(frames)} frames, {size}x{size})")


if __name__ == "__main__":
    main()
