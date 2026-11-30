"""ЛР 9. Скриншоты для отчёта: вход, источник данных (Save & test), дашборд, редактор запроса в режиме Code."""
from playwright.sync_api import sync_playwright

G = "http://127.0.0.1:3000"
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1440, "height": 900}, locale="ru-RU")
    page.goto(G + "/login")
    page.wait_for_selector("input[name=user]")
    page.screenshot(path="screens/01_login.png")
    page.fill("input[name=user]", "admin")
    page.fill("input[name=password]", "admin")
    page.keyboard.press("Enter")
    page.wait_for_url("**/*", wait_until="networkidle")
    if "change-password" in page.url:                 # при первом входе Grafana просит сменить пароль
        page.screenshot(path="screens/02_change_password.png")
        page.get_by_role("button", name="Skip").click()
    page.goto(G + "/connections/datasources/edit/studentsdb")
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name="Save & test").click()
    page.wait_for_selector("text=Database Connection OK", timeout=15000)
    page.screenshot(path="screens/03_datasource.png", full_page=True)
    page.goto(G + "/d/lab9?orgId=1&kiosk=tv")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(3000)
    page.screenshot(path="screens/04_dashboard.png")
    page.goto(G + "/d/lab9?orgId=1&editPanel=1")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(3000)
    page.screenshot(path="screens/05_panel_code.png")
    print("ok", page.url)
