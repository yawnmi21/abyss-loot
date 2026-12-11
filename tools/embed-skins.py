"""英雄外觀：把 art/skins/<鍵>.png 裁成正方形、縮成 168×168 WebP、套圓形遮罩，轉成 base64 寫進 index.html 的 SKI 區塊；
另存 640×640 的放大圖到 skins/<鍵>.webp（要進 git，點了才下載）。
需求：pip install pillow
用法：python tools/embed-skins.py
檔名（不含 .png）要對應 index.html 的 SKN 鍵；沒有圖的外觀在遊戲裡顯示預設圓形。
"""
import base64
import io
import pathlib
import re

from PIL import Image, ImageChops, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "skins"
HTML = ROOT / "index.html"
BIG = 640  # 放大圖
SZ = 168  # 外觀頁 56 px × iPhone 3 倍


def conv(p):
    im = Image.open(p).convert("RGBA")
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    im.resize((BIG, BIG), Image.Resampling.LANCZOS).save(ROOT / "skins" / f"{p.stem}.webp", "WEBP", quality=85)
    im = im.resize((SZ, SZ), Image.Resampling.LANCZOS)
    m = Image.new("L", (SZ * 4, SZ * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, SZ * 4 - 1, SZ * 4 - 1), fill=255)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), m.resize((SZ, SZ), Image.Resampling.LANCZOS)))
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=85)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def main():
    html = HTML.read_text(encoding="utf-8")
    keys = set(re.findall(r"\['([a-z0-9]+)','[^']*','[^']*',", html[html.index("const SKN="):html.index("/*SKN*/")]))
    data = {}
    (ROOT / "skins").mkdir(exist_ok=True)
    for p in sorted(SRC.glob("*.png")):
        if p.stem not in keys:
            print("略過（SKN 沒有這個鍵）：", p.name)
            continue
        data[p.stem] = conv(p)
    js = "const SKI={" + ",".join(f"{k}:'{v}'" for k, v in data.items()) + "};/*SKI*/"
    html, n = re.subn(r"const SKI=\{.*?\};/\*SKI\*/", lambda _: js, html, flags=re.S)
    assert n == 1, "index.html 找不到 SKI 區塊"
    HTML.write_text(html, encoding="utf-8")
    print(f"已寫入 {len(data)} 張：{', '.join(data) or '無'}；缺圖：{', '.join(sorted(keys - set(data))) or '無'}")
    print(f"SKI 區塊大小 {len(js) // 1024} KB。記得執行 npm run ios:sync")


main()
