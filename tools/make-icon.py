"""產生 App 圖示：python tools/make-icon.py → icon-512.png、apple-touch-icon.png（180px）。"""
import pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
N = 512
img = Image.new("RGB", (N, N), "#0e0b09")
glow = Image.new("RGB", (N, N), "#0e0b09")
ImageDraw.Draw(glow).ellipse((60, 90, 452, 482), fill="#5a2a0c")
img = Image.blend(img, glow.filter(ImageFilter.GaussianBlur(70)), 1)
font = ImageFont.truetype("C:/Windows/Fonts/NotoSerifTC-VF.ttf", 330)
try:
    font.set_variation_by_axes([900])
except Exception:
    pass  # 非可變字型就用預設字重
mask = Image.new("L", (N, N))
ImageDraw.Draw(mask).text((N / 2, N / 2 + 10), "淵", font=font, anchor="mm", fill=255)
grad = Image.new("RGB", (N, N))
gd = ImageDraw.Draw(grad)
for y in range(N):  # 由上而下：淡金 → 餘燼橘
    t = y / N
    gd.line((0, y, N, y), fill=(255, int(217 - 95 * t), int(168 - 142 * t)))
img.paste(grad, mask=mask)
img.save(ROOT / "icon-512.png")
img.resize((180, 180), Image.LANCZOS).save(ROOT / "apple-touch-icon.png")
print("ok")
