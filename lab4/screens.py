"""ЛР 4. Скриншоты ключевых моментов для отчёта (сами проверки — в tests/saucedemo.spec.js)."""
from playwright.sync_api import sync_playwright

URL = "https://www.saucedemo.com"


def login(page, user):
    page.goto(URL)
    page.fill("[data-test=username]", user)
    page.fill("[data-test=password]", "secret_sauce")
    page.click("[data-test=login-button]")
    if user != "locked_out_user":
        page.wait_for_url("**/inventory.html")
        page.wait_for_load_state("networkidle")


def reset_and_logout(page):
    page.click("#react-burger-menu-btn")
    page.click("[data-test=reset-sidebar-link]")
    page.click("[data-test=logout-sidebar-link]")


with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1280, "height": 800})

    # standard_user: в корзине остаются Onesie и Red T-Shirt — как в конце сценария 1
    login(page, "standard_user")
    page.click("[data-test=add-to-cart-sauce-labs-onesie]")
    page.click("[data-test='add-to-cart-test.allthethings()-t-shirt-(red)']")
    page.click("[data-test=shopping-cart-link]")
    page.click("[data-test=checkout]")
    page.fill("[data-test=firstName]", "test")
    page.fill("[data-test=lastName]", "autotest")
    page.fill("[data-test=postalCode]", "123")
    page.click("[data-test=continue]")
    page.screenshot(path="screens/01_standard_total.png", full_page=True)
    page.click("[data-test=finish]")
    page.screenshot(path="screens/02_standard_complete.png")
    reset_and_logout(page)

    login(page, "locked_out_user")
    page.screenshot(path="screens/03_locked_out.png")

    login(page, "problem_user")
    page.screenshot(path="screens/04_problem_inventory.png")
    page.click("[data-test=add-to-cart-sauce-labs-backpack]")
    page.click("[data-test=shopping-cart-link]")
    page.click("[data-test=checkout]")
    page.fill("[data-test=firstName]", "test")
    page.fill("[data-test=lastName]", "autotest")
    page.fill("[data-test=postalCode]", "123")
    page.screenshot(path="screens/05_problem_checkout.png")
    reset_and_logout(page)

    login(page, "error_user")
    for item in ["sauce-labs-backpack", "sauce-labs-bike-light", "sauce-labs-bolt-t-shirt"]:
        page.click(f"[data-test=add-to-cart-{item}]")
    page.screenshot(path="screens/06_error_inventory.png")
    reset_and_logout(page)
    print("ok")
