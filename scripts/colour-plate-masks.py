"""Separates each Ishihara plate's figure colour from its ground by pixel colour (CIE Lab), so the number can be read
from a clean two-tone mask instead of the dots. Usage: python scripts/colour-plate-masks.py <out dir>
Plates 1-13 and 22-25: the figure is the orange/red dots (a* high). Plates 14-21: the figure is the green dots (a* low).
For 22-25 two masks: bright red (deutan reads it) and dark maroon (protan reads it)."""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw
out = sys.argv[1]
S = 233
def lab(n):
    img = cv2.imread(f"public/color-plates/{n}.jpg"); img = cv2.resize(img, (S, S))
    return img, cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(float)
def blur(m): return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.0)
def tile(m, label):
    im = Image.fromarray((255 - np.clip(blur(m) * 255, 0, 255)).astype(np.uint8)).convert("RGB")
    ImageDraw.Draw(im).text((4, 4), label, fill="blue"); return im
tiles = []
for n in range(1, 26):
    img, L = lab(n)
    white = (L[:, :, 0] > 225)
    a = L[:, :, 1] - 128; b = L[:, :, 2] - 128
    if n in (22, 23, 24, 25):
        bright = (a > 40) & (L[:, :, 0] > 120) & ~white          # bright red
        dark = (a > 12) & (L[:, :, 0] <= 120) & ~white & (a < 40)   # maroon
        tiles += [tile(bright, f"{n} bright red"), tile(dark, f"{n} dark maroon")]
    elif n in range(14, 22):
        tiles.append(tile((a < -4) & ~white, f"{n} green dots"))
    else:
        tiles.append(tile((a > 25) & (b > 15) & ~white, f"{n} orange/red dots"))
cols = 6; rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (S * cols, S * rows), "white")
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * S, (i // cols) * S))
sheet.save(out + "/masks.jpg", quality=85)
