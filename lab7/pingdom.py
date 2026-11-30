"""ЛР 7, задание 4. Pingdom Website Speed Test через веб-интерфейс (Playwright): оценка, размер, время загрузки."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path("psi/pingdom.json")
results = json.loads(OUT.read_text()) if OUT.exists() else {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    for site in sys.argv[1:]:
        page = browser.new_page(viewport={"width": 1300, "height": 1100})
        page.goto("https://tools.pingdom.com/", timeout=60000)
        try:
            page.click("#onetrust-reject-all-handler", timeout=8000)    # убрать баннер cookie
        except Exception:
            pass
        page.fill("#urlInput", f"https://{site}/")
        page.click("input.test-button")
        try:
            page.wait_for_selector("text=Performance grade", timeout=150000)
            page.wait_for_timeout(4000)
            text = page.inner_text("body")
            results[site] = text[text.find("Performance grade"):][:400]
            print(site, results[site].replace("\n", " | ")[:300])
        except Exception as e:
            print(site, "ошибка:", str(e)[:120])
        page.screenshot(path=f"screens/pingdom_{site}.png")
        page.close()
        OUT.write_text(json.dumps(results, ensure_ascii=False, indent=1))
