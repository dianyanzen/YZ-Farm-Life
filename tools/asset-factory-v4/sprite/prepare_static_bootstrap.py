"""Stage one preserved review-render frame for runtime loading before animation.

This is a static integration candidate and supplies no motion evidence. The full
square review render is resized uniformly and padded into a taller frame.
"""
import argparse
from pathlib import Path

from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
image = Image.open(args.source).convert("RGBA")
if image.width != image.height:
    raise ValueError("Expected the unmodified square review-render frame")
for method, scale in (("native", 1), ("supersampled", 4)):
    directory = args.output / method / "idle"
    directory.mkdir(parents=True, exist_ok=True)
    resized = image.resize((64 * scale, 64 * scale), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (64 * scale, 80 * scale))
    canvas.paste(resized, (0, 16 * scale))
    canvas.save(directory / "frame-000.png", optimize=True)
