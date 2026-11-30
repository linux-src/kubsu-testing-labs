# Проверка ответов прямо в тренажёрах: вводим селектор, жмём Enter
# и смотрим, засчитала ли игра уровень.
from playwright.sync_api import sync_playwright

from answers import CSS, XPATH


def check_css_diner(page):
    page.goto("https://flukeout.github.io/")
    ok = 0
    for i, sel in enumerate(CSS):
        # игра сама переходит на следующий уровень после верного ответа
        page.wait_for_function(f"currentLevel === {i}", timeout=10000)
        page.fill("input", sel)
        page.press("input", "Enter")
        page.wait_for_timeout(1200)
        done = page.evaluate(f"!!(progress.guessHistory[{i}] && progress.guessHistory[{i}].correct)")
        print(f"CSS   {i + 1:2}: {'OK ' if done else 'FAIL'} {sel}")
        ok += done
    return ok


def check_xpath_diner(page):
    page.goto("https://lms.threadqa.ru/xpath-practice-hub/xpath-dinner", wait_until="networkidle")
    inp = page.locator("#xpath-input:visible").first
    ok = 0
    for i, sel in enumerate(XPATH):
        before = page.inner_text("body")
        inp.fill(sel)
        inp.press("Enter")
        page.wait_for_function(f"!document.body.innerText.includes('Уровень {i + 1} из 21')", timeout=5000) \
            if i < len(XPATH) - 1 else page.wait_for_timeout(1500)
        body = page.inner_text("body")
        done = f"Уровень {i + 2} из 21" in body or i == len(XPATH) - 1
        print(f"XPath {i + 1:2}: {'OK ' if done else 'FAIL'} {sel}")
        ok += done
    page.screenshot(path="xpath_diner_final.png", full_page=True)
    return ok


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1400, "height": 1000})
    xpath_passed = check_xpath_diner(page)
    print("XPath Diner:", xpath_passed, "/", len(XPATH))
    page = browser.new_page(viewport={"width": 1400, "height": 1000})  # чистый профиль для CSS Diner
    css_passed = check_css_diner(page)
    print("CSS Diner:", css_passed, "/", len(CSS))
    page.screenshot(path="css_diner_final.png")
    browser.close()
raise SystemExit(xpath_passed != len(XPATH) or css_passed != len(CSS))
