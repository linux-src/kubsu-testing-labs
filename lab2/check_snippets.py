# Прогон сниппетов в настоящем браузере: открываем страницу, вставляем код сниппета
# как обычный <script> (так же, как его выполнил бы DevTools), ждём и проверяем результат.
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://the-internet.herokuapp.com"
HERE = Path(__file__).parent

# сниппет, страница, сколько ждать (мс), JS-проверка результата
CASES = [
    ("01_add_remove.js", "/add_remove_elements/", 3500,
     "document.querySelectorAll('button.added-manually').length === 3"),
    ("02_challenging_dom.js", "/challenging_dom", 500, "location.hash === '#delete'"),
    ("03_checkboxes.js", "/checkboxes", 300,
     "(b => b[0].checked && !b[1].checked)(document.querySelectorAll('#checkboxes input'))"),
    ("04_dropdown.js", "/dropdown", 5500, "document.querySelector('#dropdown').value === '2'"),
    ("05_entry_ad.js", "/entry_ad", 3000, "document.querySelector('#modal').style.display === 'none'"),
    ("06_login.js", "/login", 2000,
     "location.pathname === '/secure' && document.querySelector('#flash').textContent.includes('You logged into')"),
    ("07_dynamic_controls.js", "/dynamic_controls", 16000,
     "document.querySelector('#checkbox-example input').checked"
     " && document.querySelector('#input-example input').disabled"
     " && document.querySelector('#input-example input').value === 'Привет из автотеста'"),
    ("08_horizontal_slider.js", "/horizontal_slider", 11000, "document.querySelector('#range').textContent === '5'"),
    ("09_hovers.js", "/hovers", 11000, "location.pathname === '/users/2'"),
    ("10_sortable_tables.js", "/tables", 6000,
     "[...document.querySelectorAll('#table1 tbody tr td:nth-child(4)')].map(t => t.textContent).join() "
     "=== '$50.00,$50.00,$51.00,$100.00'"),
    ("11_large_dom.js", "/large", 500,
     "document.getElementById('sibling-41.2').firstChild.textContent === 'Баландин'"
     " && document.querySelector('#large-table tbody tr:nth-child(41) td.column-2').textContent === 'Баландин'"),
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
        page.wait_for_load_state()
        ok = page.evaluate(check)
        page.screenshot(path=str(HERE / "screens" / name.replace(".js", ".png")))
        print(f"{'OK  ' if ok else 'FAIL'} {name}")
        for line in logs:
            if "Failed to load resource" in line:
                continue  # страница тянет внешние скрипты рекламы/аналитики, к тесту не относится
            print("      ", line[:160])
        passed += ok
        page.close()
    browser.close()
print(f"Итого: {passed}/{len(CASES)}")
raise SystemExit(passed != len(CASES))
