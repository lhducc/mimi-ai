"""Export installation/browser icons from the unchanged original MiMi artwork.

Run from anywhere: python frontend/scripts/export_icons.py
Requires Pillow for deterministic crop/resize and ICO encoding, not image generation.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = Image.open(root / "src/shared/assets/brand/mimi-app-icon-source.png").convert("RGBA")
output = root / "public/icons"
output.mkdir(parents=True, exist_ok=True)

# Remove the source sheet's outer transparent margin, not the mascot artwork.
# This square includes the existing pink-purple icon tile up to its edges.
tile = source.crop((120, 132, 1124, 1136))
background = Image.new("RGBA", tile.size, "#ac28df")
background.alpha_composite(tile)
tile = background.convert("RGB")
for size in (64, 192, 512):
    tile.resize((size, size), Image.Resampling.LANCZOS).save(output / f"pwa-{size}x{size}.png")
tile.resize((512, 512), Image.Resampling.LANCZOS).save(output / "maskable-icon-512x512.png")
tile.resize((180, 180), Image.Resampling.LANCZOS).save(output / "apple-touch-icon-180x180.png")

# At tab sizes, prioritise the face/headphones over the decorative tile border.
favicon = source.crop((192, 256, 1048, 1112)).convert("RGB")
favicon.save(output / "favicon-v2.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
for size in (16, 32):
    favicon.resize((size, size), Image.Resampling.LANCZOS).save(output / f"favicon-{size}x{size}-v2.png")
# Retain the conventional fallback URL as well.
favicon.save(output / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
