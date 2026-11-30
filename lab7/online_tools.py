"""ЛР 7, задание 4. PageSpeed Insights и Pingdom через их веб-интерфейс (Playwright): оценки и скриншоты."""
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

SITES = sys.argv[1:] or ["kubsu.ru"]
OUT = Path("psi")
OUT.mkdir(exist_ok=True)
results = json.loads((OUT / "scores.json").read_text()) if (OUT / "scores.json").exists() else {}

with sync_playwright() as p:
    browser = p.chromium.launch()
    for site in SITES:
        for mode in ("mobile", "desktop"):
            page = browser.new_page(viewport={"width": 1300, "height": 1000}, locale="ru-RU")
            page.goto(f"https://pagespeed.web.dev/analysis?url=https%3A%2F%2F{site}%2F&form_factor={mode}",
                      timeout=60000)
            try:
                # ждём круговую оценку производительности (появляется после анализа)
                page.wait_for_selector(".lh-gauge__percentage", timeout=150000)
                page.wait_for_timeout(3000)
                tab = page.locator(f"[role=tabpanel]:visible").first
                gauges = tab.locator(".lh-gauge__wrapper").all()
                scores = {}
                for g in gauges[:4]:
                    label = g.locator(".lh-gauge__label").inner_text().strip()
                    value = g.locator(".lh-gauge__percentage").inner_text().strip()
                    if label:
                        scores[label] = value
                metrics = {}
                for m in tab.locator(".lh-metric").all()[:6]:
                    metrics[m.locator(".lh-metric__title").inner_text().strip()] = m.locator(".lh-metric__value").inner_text().strip()
                results.setdefault(site, {})[mode] = {"scores": scores, "metrics": metrics}
                print(site, mode, scores, metrics)
                page.screenshot(path=f"screens/psi_{site}_{mode}.png")
            except Exception as e:
                print(site, mode, "ошибка:", str(e)[:150])
                page.screenshot(path=f"screens/psi_{site}_{mode}_error.png")
            page.close()
            (OUT / "scores.json").write_text(json.dumps(results, ensure_ascii=False, indent=1))
