# Прогон сниппетов ЛР 3 в настоящем браузере (так же, как в ЛР 2).
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://uitestingplayground.com"
HERE = Path(__file__).parent

CASES = [
    ("01_text_input.js", "/textinput", 300,
     "document.querySelector('#updatingButton').textContent === 'Autotest'"),
    ("02_scrollbars.js", "/scrollbars", 800, "true"),   # результат — в логе (PASS/FAIL)
    ("03_dynamic_table.js", "/dynamictable", 300, "true"),
    ("04_progress_bar.js", "/progressbar", 30000,
     "/Result: [0-9]+/.test(document.querySelector('#result').textContent)"),
    ("05_visibility.js", "/visibility", 500, "!document.getElementById('removedButton')"),
    ("06_animated_button.js", "/animation", 6000,
     "document.querySelector('#opstatus').textContent.includes('Moving Target clicked')"
     " && !document.querySelector('#opstatus').textContent.includes('spin')"),
    ("07_disabled_input.js", "/disabledinput", 6000,
     "document.querySelector('#opstatus').textContent.includes('Value changed to: Autotest')"),
]

passed = 0
with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, path, wait_ms, check in CASES:
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        logs = []
        page.on("console", lambda m: logs.append(m.text))
        page.goto(BASE + path)
        page.add_script_tag(content=(HERE / "snippets" / name).read_text())
        page.wait_for_timeout(wait_ms)
        ok = page.evaluate(check) and not any("FAIL" in line for line in logs)
        page.screenshot(path=str(HERE / "screens" / name.replace(".js", ".png")))
        print(f"{'OK  ' if ok else 'FAIL'} {name}")
        for line in logs:
            if "Failed to load resource" not in line:
                print("      ", line[:160])
        passed += ok
        page.close()
    browser.close()
print(f"Итого: {passed}/{len(CASES)}")
raise SystemExit(passed != len(CASES))
