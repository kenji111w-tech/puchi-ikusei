"""④ ぷちぷち育成の アイコン（オリジナルの図形）: python3 tools/make_icons.py"""
from PIL import Image, ImageDraw
import os
S = 2048
img = Image.new("RGB", (S, S), "#fde8ef")
d = ImageDraw.Draw(img)
ol = "#3a2a2a"; w = 44
# じめん
d.ellipse([200, 1560, 1848, 1900], fill="#bfe3a8")
# たまごの から（うしろ）
d.pieslice([520, 1150, 1528, 1800], 0, 180, fill="#fff3ee", outline=ol, width=w)
d.line([(520, 1475), (640, 1390), (760, 1480), (880, 1390), (1000, 1480), (1120, 1390), (1240, 1480), (1360, 1390), (1528, 1475)], fill=ol, width=w)
# からだ
d.ellipse([440, 520, 1608, 1560], fill="#ffa8ba", outline=ol, width=w)
d.ellipse([720, 1060, 1328, 1480], fill="#ffe0e7")
# め・ほっぺ・くち
for cx in (800, 1248):
    d.ellipse([cx - 70, 860, cx + 70, 1050], fill=ol)
    d.ellipse([cx - 10, 880, cx + 40, 930], fill="#ffffff")
for cx in (650, 1398):
    d.ellipse([cx - 90, 1030, cx + 90, 1120], fill="#ff7f97")
d.arc([944, 1000, 1104, 1130], 20, 160, fill=ol, width=36)
# ふたば
d.line([(1024, 540), (1024, 360)], fill=ol, width=40)
d.ellipse([760, 250, 1024, 420], fill="#7ccf8a", outline=ol, width=34)
d.ellipse([1024, 220, 1300, 400], fill="#7ccf8a", outline=ol, width=34)
# ぷに マーク
d.arc([1560, 380, 1800, 620], 200, 340, fill=ol, width=30)
d.arc([1610, 460, 1850, 700], 200, 340, fill=ol, width=30)
out = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(out, exist_ok=True)
for n in (180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(out, f"icon-{n}.png"), optimize=True)
print("ok")
