"""Gera os PNGs do PWA a partir da mesma geometria do favicon.svg (Pillow).

Uso: python scripts/gen-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public"
SS = 4  # supersampling
TOP, BOTTOM = (0x8B, 0x5C, 0xFF), (0x4B, 0x1F, 0xD1)
YELLOW = (0xFF, 0xD2, 0x3F, 255)
BOLT = [(286, 146), (178, 282), (250, 282), (228, 366), (336, 226), (262, 226)]


def gradient(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)) + (255,)
    return img


def render(size: int, rounded: bool, scale: float) -> Image.Image:
    S = size * SS
    k = S / 512
    bg = gradient(256).resize((S, S))
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    if rounded:
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=116 * k, fill=255)
    else:
        md.rectangle([0, 0, S, S], fill=255)
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    img.paste(bg, (0, 0), mask)

    # desenho em camada própria (escala p/ área segura do maskable)
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = S / 2

    def p(x, y):
        return (c + (x - 256) * k * scale, c + (y - 256) * k * scale)

    r_out = (150 + 18) * k * scale
    w = round(36 * k * scale)
    box = [c - r_out, c - r_out, c + r_out, c + r_out]
    track = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(track).ellipse(box, outline=(255, 255, 255, 46), width=w)
    layer = Image.alpha_composite(layer, track)
    d = ImageDraw.Draw(layer)
    d.arc(box, start=-90, end=180, fill=(255, 255, 255, 255), width=w)
    cap = 18 * k * scale
    for (x, y) in [(256, 106), (106, 256)]:
        cx, cy = p(x, y)
        d.ellipse([cx - cap, cy - cap, cx + cap, cy + cap], fill=(255, 255, 255, 255))
    pts = [p(x, y) for x, y in BOLT]
    d.polygon(pts, fill=YELLOW)
    d.line(pts + [pts[0]], fill=YELLOW, width=round(14 * k * scale), joint="curve")

    img = Image.alpha_composite(img, layer)
    return img.resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(exist_ok=True)
    render(192, True, 1).save(OUT / "pwa-192.png")
    render(512, True, 1).save(OUT / "pwa-512.png")
    render(512, False, 0.8).save(OUT / "maskable-512.png")
    render(180, False, 0.9).convert("RGB").save(OUT / "apple-touch-icon.png")
    print("ok ->", OUT)


if __name__ == "__main__":
    main()
