"""
Makes the pictures that WhatsApp, Facebook and others show with a link: 1200 x 630 JPG
with the brand in the corner, in src/images/cards/. The build says which ones are missing.
    python tools/make-cards.py id [id ...]      or --all for every photograph in src/images
Needs Pillow.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMAGES, CARDS = ROOT / "src" / "images", ROOT / "src" / "images" / "cards"
W, H = 1200, 630


def fit(picture):
    """Fills 1200 x 630 and keeps a little more of the upper part, where the faces are."""
    scale = max(W / picture.width, H / picture.height)
    picture = picture.resize((round(picture.width * scale), round(picture.height * scale)), Image.LANCZOS)
    left, top = (picture.width - W) // 2, round((picture.height - H) * 0.42)
    return picture.crop((left, top, left + W, top + H))


def label():
    """White plate with the orange tile and the name, drawn at four times the size for clean edges."""
    k = 4
    icon = Image.open(ROOT / "src" / "static" / "icon-512.png").convert("RGBA").resize((54 * k, 54 * k), Image.LANCZOS)
    font = ImageFont.truetype(str(ROOT / "tools" / "fonts" / "Poppins-SemiBold.ttf"), 29 * k)
    width = 54 * k + 16 * k + round(font.getlength("Mister Pandit")) + 38 * k
    plate = Image.new("RGBA", (width, 78 * k), (0, 0, 0, 0))
    draw = ImageDraw.Draw(plate)
    draw.rounded_rectangle((0, 0, width - 1, 78 * k - 1), 24 * k, fill=(255, 255, 255, 255))
    plate.alpha_composite(icon, (12 * k, 12 * k))
    draw.text((82 * k, 39 * k), "Mister Pandit", font=font, fill=(23, 37, 84, 255), anchor="lm")
    return plate.resize((width // k, 78), Image.LANCZOS)


def card(source, plate):
    picture = fit(Image.open(source).convert("RGB")).convert("RGBA")
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x, y = 36, H - 36 - plate.height
    ImageDraw.Draw(shadow).rounded_rectangle((x, y + 6, x + plate.width, y + 6 + plate.height), 24, fill=(10, 16, 40, 120))
    picture.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    picture.alpha_composite(plate, (x, y))
    return picture.convert("RGB")


if __name__ == "__main__":
    listed = json.loads((IMAGES / "images.json").read_text(encoding="utf-8"))
    wanted = [i for i in listed if not i.endswith("-tall")] if sys.argv[1:] == ["--all"] else sys.argv[1:]
    CARDS.mkdir(exist_ok=True)
    plate, total = label(), 0
    for name in wanted:
        source = next((p for n in (1536, 800) if (p := IMAGES / f"{name}-{n}.webp").exists()), None)
        if not source:
            print("no photograph:", name)
            continue
        out = CARDS / f"{name}.jpg"
        card(source, plate).save(out, quality=76, optimize=True, progressive=True)
        total += out.stat().st_size
    print(f"{len(wanted)} cards, {total / 1048576:.1f} MB")
