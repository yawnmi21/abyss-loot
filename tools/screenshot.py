"""手機尺寸截圖：開啟 index.html，玩一段時間後截戰場、角色頁、背包、裝備詳情。
需求：pip install playwright，並安裝 Chrome（或執行 playwright install chromium）。
用法：python tools/screenshot.py [等待秒數=15]
輸出：shots/ 資料夾，並印出頁面錯誤（應為空）。
"""
import asyncio
import pathlib
import sys

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "shots"
WAIT = int(sys.argv[1]) if len(sys.argv) > 1 else 15


async def launch(p):
    for kw in ({"channel": "chrome"}, {}):
        try:
            return await p.chromium.launch(**kw)
        except Exception:
            continue
    raise SystemExit("找不到可用的 Chrome／Chromium，請先執行：playwright install chromium")


async def main():
    OUT.mkdir(exist_ok=True)
    async with async_playwright() as p:
        browser = await launch(p)
        page = await browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        await page.goto((ROOT / "index.html").as_uri())
        await page.wait_for_timeout(WAIT * 1000)
        await page.screenshot(path=str(OUT / "1-arena.png"))
        await page.evaluate("window.scrollTo(0, 560)")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(OUT / "2-character.png"))
        await page.click('button[data-t="inv"]')
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(OUT / "3-inventory.png"))
        tile = await page.query_selector(".grid .it")
        if tile:
            await tile.click()
            await page.wait_for_timeout(300)
            await page.screenshot(path=str(OUT / "4-item-sheet.png"))
        print("截圖完成：", OUT)
        print("頁面錯誤：", errors or "無")
        await browser.close()


asyncio.run(main())
