"""竜の巣のアイコン（竜の頭・オリジナルの図形）: python3 tools/make_icons.py"""
from PIL import Image, ImageDraw
import os
S = 1024
img = Image.new("RGB", (S, S), (12, 15, 13))
d = ImageDraw.Draw(img)
for r in range(420, 0, -20):
    a = int(40 * (1 - r / 420))
    d.ellipse([512 - r, 600 - r, 512 + r, 600 + r], fill=(12 + a, 15 + a // 2, 13))
body, wing, belly, eye = (184, 57, 43), (110, 29, 22), (240, 163, 92), (255, 210, 90)
# 角
d.polygon([(380, 330), (250, 140), (300, 120), (430, 320)], fill=wing)
d.polygon([(644, 330), (774, 140), (724, 120), (594, 320)], fill=wing)
# 頭
d.polygon([(300, 360), (512, 250), (724, 360), (660, 700), (512, 780), (364, 700)], fill=body)
d.polygon([(400, 600), (624, 600), (590, 760), (434, 760)], fill=belly)
# 目
d.polygon([(360, 440), (470, 470), (450, 500), (380, 490)], fill=eye)
d.polygon([(664, 440), (554, 470), (574, 500), (644, 490)], fill=eye)
d.rectangle([418, 462, 430, 500], fill=(12, 15, 13))
d.rectangle([594, 462, 606, 500], fill=(12, 15, 13))
d.ellipse([470, 680, 490, 700], fill=(12, 15, 13)); d.ellipse([534, 680, 554, 700], fill=(12, 15, 13))
for x in (470, 512, 554):
    d.polygon([(x - 22, 280), (x, 200), (x + 22, 280)], fill=wing)
d.rectangle([0, 930, S, S], fill=(232, 176, 74))
out = os.path.join(os.path.dirname(__file__), "..", "icons")
for n in (180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(out, f"icon-{n}.png"), optimize=True)
print("ok")
