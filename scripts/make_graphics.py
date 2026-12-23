#!/usr/bin/env python3
"""Original PIL artwork for OCHAGWU Sleep Sounds: launcher icons, store
icon/feature graphic and phone screenshots (faithful render of the UI,
drawn because this build VM has no headless browser).
Author: Isaac Ochagwu Ijachi."""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
NAVY1, NAVY2 = (11, 16, 38), (43, 42, 94)
GOLD, INK, MUTED = (255, 217, 122), (238, 241, 255), (185, 194, 232)
CARD = (33, 40, 88)
CARD_ON = (72, 86, 166)


def font(path, size):
    return ImageFont.truetype(path, size)


def gradient(w, h, top=NAVY1, bottom=NAVY2):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(h - 1, 1)
        d.line([(0, y), (w, y)],
               fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def stars(d, w, h, seed=7, count=90):
    r = random.Random(seed)
    for _ in range(count):
        x, y, s = r.uniform(0, w), r.uniform(0, h), r.uniform(1, 3.2)
        c = r.choice([(255, 255, 255), (223, 230, 255), (255, 238, 194)])
        d.ellipse([x - s, y - s, x + s, y + s], fill=c)


def crescent(img, cx, cy, radius, color=GOLD, cut=None):
    """Crescent moon composited with a true alpha punch (no visible disc)."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([cx - radius, cy - radius, cx + radius, cy + radius],
              fill=color + (255,))
    off, r2 = radius * 0.45, radius * 0.86
    mask = Image.new("L", img.size, 255)
    md = ImageDraw.Draw(mask)
    md.ellipse([cx + off - r2, cy - off - r2, cx + off + r2, cy - off + r2], fill=0)
    layer.putalpha(Image.composite(layer.getchannel("A"),
                                   Image.new("L", img.size, 0), mask))
    img.alpha_composite(layer)


def wave_bars(d, cx, cy, scale=1.0, color=(140, 160, 255)):
    heights = [0.35, 0.6, 1.0, 0.7, 0.45, 0.8, 0.5]
    bw, gap = 14 * scale, 12 * scale
    total = len(heights) * bw + (len(heights) - 1) * gap
    x = cx - total / 2
    for hh in heights:
        h = 90 * scale * hh
        d.rounded_rectangle([x, cy - h / 2, x + bw, cy + h / 2],
                            radius=bw / 2, fill=color)
        x += bw + gap


def make_icon(size=1024):
    img = gradient(size, size, (16, 23, 69), (43, 42, 94)).convert("RGBA")
    d = ImageDraw.Draw(img)
    stars(d, size, size, seed=11, count=70)
    crescent(img, size * 0.46, size * 0.42, size * 0.27,
             cut=(24, 30, 80))
    d = ImageDraw.Draw(img)
    wave_bars(d, size / 2, size * 0.80, scale=size / 1024 * 1.15)
    return img.convert("RGB")


def save_icon_set():
    icon = make_icon(1024)
    sizes = {"mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96,
             "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}
    for folder, px in sizes.items():
        path = os.path.join(ROOT, "android", "res", folder, "ic_launcher.png")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        icon.resize((px, px), Image.LANCZOS).save(path)
    icon.resize((512, 512), Image.LANCZOS).save(
        os.path.join(ROOT, "store", "icon-512.png"))
    # Windows / MSIX assets
    win = os.path.join(ROOT, "windows", "resources", "icons")
    os.makedirs(win, exist_ok=True)
    icon.resize((256, 256), Image.LANCZOS).save(os.path.join(win, "appIcon.png"))
    icon.resize((256, 256), Image.LANCZOS).save(os.path.join(win, "trayIcon.png"))
    assets = os.path.join(ROOT, "windows", "msix-assets")
    os.makedirs(assets, exist_ok=True)
    for name, (w, h) in {
        "StoreLogo.png": (50, 50), "Square44x44Logo.png": (44, 44),
        "Square150x150Logo.png": (150, 150), "Square310x310Logo.png": (310, 310),
        "Wide310x150Logo.png": (310, 150), "LockScreenLogo.png": (24, 24),
    }.items():
        if w == h:
            icon.resize((w, h), Image.LANCZOS).save(os.path.join(assets, name))
        else:
            tile = gradient(w, h, (16, 23, 69), (43, 42, 94))
            tile.paste(icon.resize((h, h), Image.LANCZOS), ((w - h) // 2, 0))
            tile.save(os.path.join(assets, name))
    # Installer .ico
    icon.resize((256, 256), Image.LANCZOS).save(
        os.path.join(ROOT, "windows", "OchagwuSleepSounds.ico"),
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])


def rounded(d, box, radius, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(d, xy, s, fnt, fill=INK, anchor="la"):
    d.text(xy, s, font=fnt, fill=fill, anchor=anchor)


def slider(d, x, y, w, frac):
    d.rounded_rectangle([x, y - 4, x + w, y + 4], radius=4, fill=(96, 104, 158))
    d.rounded_rectangle([x, y - 4, x + w * frac, y + 4], radius=4, fill=GOLD)
    cx = x + w * frac
    d.ellipse([cx - 11, y - 11, cx + 11, y + 11], fill=GOLD)


def phone_screenshot(variant=1):
    W, H = 720, 1280
    img = gradient(W, H).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    stars(d, W, H, seed=5, count=110)
    crescent(img, W // 2, 108, 46, cut=(15, 21, 58))
    d = ImageDraw.Draw(img, "RGBA")
    text(d, (W // 2, 178), "OCHAGWU Sleep Sounds", font(BOLD, 40), anchor="ma")
    text(d, (W // 2, 230), "Mix calming layers, set the timer, drift off.",
         font(REG, 23), MUTED, "ma")
    for i, badge in enumerate(["100% offline", "No ads", "No subscription"]):
        x = 118 + i * 178
        rounded(d, [x, 272, x + 162, 310], 19, fill=(36, 43, 94),
                outline=(90, 100, 160))
        text(d, (x + 81, 291), badge, font(REG, 19), GOLD, "mm")

    # Player panel
    rounded(d, [36, 336, W - 36, 512], 24, fill=CARD, outline=(80, 90, 150))
    rounded(d, [60, 372, 300, 448], 38, fill=GOLD)
    d.polygon([(96, 392), (96, 428), (126, 410)], fill=(27, 36, 80))
    text(d, (196, 410), "Play mix", font(BOLD, 30), (27, 36, 80), "mm")
    text(d, (60, 466), "Your mix:  Rain  ·  Brown Noise", font(REG, 22), INK)
    text(d, (330, 372), "Master volume", font(REG, 20), MUTED)
    slider(d, 330, 412, 300, 0.8)

    if variant == 1:
        # Sound grid
        text(d, (36, 544), "Mix your layers", font(BOLD, 30))
        sounds = [("Rain", "Soft steady rainfall", 0.75, True),
                  ("Ocean", "Slow waves on shore", 0.7, False),
                  ("White Noise", "Bright, even masking", 0.7, False),
                  ("Pink Noise", "Balanced, natural hiss", 0.7, False),
                  ("Brown Noise", "Deep, rumbling calm", 0.6, True),
                  ("Fan", "Cosy room fan hum", 0.7, False),
                  ("Night Crickets", "Warm night chorus", 0.7, False),
                  ("Fireplace", "Gentle crackling fire", 0.7, False)]
        for i, (name, blurb, vol, on) in enumerate(sounds):
            col, row = i % 2, i // 2
            x, y = 36 + col * 332, 596 + row * 158
            rounded(d, [x, y, x + 316, y + 142], 18,
                    fill=CARD_ON if on else CARD,
                    outline=GOLD if on else (80, 90, 150), width=3 if on else 1)
            text(d, (x + 20, y + 16), name, font(BOLD, 25))
            text(d, (x + 20, y + 52), blurb, font(REG, 19), MUTED)
            slider(d, x + 20, y + 108, 210, vol if on else 0.7)
            text(d, (x + 296, y + 108), f"{int(vol*100)}%", font(REG, 19), MUTED, "rm")
        text(d, (W // 2, 1246), "By Isaac Ochagwu Ijachi", font(REG, 21), MUTED, "ma")
    else:
        # Timer + presets
        text(d, (36, 544), "Sleep timer", font(BOLD, 30))
        text(d, (36, 586), "Fades out gently in the last minute.",
             font(REG, 21), MUTED)
        chips = ["Off", "5 min", "10 min", "15 min", "30 min", "45 min",
                 "1 hr", "90 min", "2 hr"]
        x, y = 36, 628
        for chip in chips:
            w = 34 + len(chip) * 15
            if x + w > W - 36:
                x, y = 36, y + 68
            on = chip == "1 hr"
            rounded(d, [x, y, x + w, y + 54], 27,
                    fill=GOLD if on else (36, 43, 94),
                    outline=(110, 120, 180))
            text(d, (x + w / 2, y + 27), chip, font(BOLD if on else REG, 22),
                 (27, 36, 80) if on else INK, "mm")
            x += w + 14
        text(d, (36, 800), "Presets", font(BOLD, 30))
        presets = [("Deep Sleep · 1 hr", "Brown noise under soft rain", True),
                   ("Rainy Night · 45 min", "Rain with a crackling fire", False),
                   ("Streamer Focus", "Low bed for streams / desktop", False),
                   ("Desktop Focus", "Quiet fan and pink for desk work", False),
                   ("Night Camp · 45 min", "Crickets around the campfire", False),
                   ("Baby Sleep · 90 min", "Womb-like white + pink blend", False)]
        for i, (name, blurb, on) in enumerate(presets):
            col, row = i % 2, i // 2
            x, y = 36 + col * 332, 850 + row * 128
            rounded(d, [x, y, x + 316, y + 112], 18,
                    fill=CARD_ON if on else CARD,
                    outline=(140, 160, 255) if on else (80, 90, 150),
                    width=3 if on else 1)
            text(d, (x + 20, y + 16), name, font(BOLD, 22))
            # wrap blurb manually at ~26 chars
            words, lines, cur = blurb.split(), [], ""
            for wd in words:
                if len(cur) + len(wd) > 26:
                    lines.append(cur); cur = wd
                else:
                    cur = (cur + " " + wd).strip()
            lines.append(cur)
            for j, line in enumerate(lines[:2]):
                text(d, (x + 20, y + 52 + j * 26), line, font(REG, 19), MUTED)
        text(d, (W // 2, 1246), "By Isaac Ochagwu Ijachi", font(REG, 21), MUTED, "ma")
    return img.convert("RGB")


def feature_graphic():
    W, H = 1024, 500
    img = gradient(W, H, (11, 16, 38), (43, 42, 94)).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    stars(d, W, H, seed=9, count=120)
    crescent(img, 190, 200, 110, cut=(18, 25, 66))
    d = ImageDraw.Draw(img, "RGBA")
    wave_bars(d, 190, 400, scale=1.1)
    text(d, (380, 130), "OCHAGWU", font(BOLD, 72))
    text(d, (380, 212), "Sleep Sounds", font(BOLD, 72), GOLD)
    text(d, (384, 310), "Rain · Ocean · Noise · Fan · Crickets · Fireplace",
         font(REG, 27), MUTED)
    text(d, (384, 356), "Mix layers · Sleep timer fade-out · 100% offline",
         font(REG, 27), MUTED)
    text(d, (384, 420), "No ads · No subscription · By Isaac Ochagwu Ijachi",
         font(REG, 24), (255, 238, 194))
    return img.convert("RGB")


def main():
    os.makedirs(os.path.join(ROOT, "store"), exist_ok=True)
    save_icon_set()
    shot1 = phone_screenshot(1)
    shot1.save(os.path.join(ROOT, "screenshot.png"))
    shot1.save(os.path.join(ROOT, "store", "phone-1.png"))
    phone_screenshot(2).save(os.path.join(ROOT, "store", "phone-2.png"))
    feature_graphic().save(os.path.join(ROOT, "store", "feature-graphic.png"))
    print("graphics done")


if __name__ == "__main__":
    main()
