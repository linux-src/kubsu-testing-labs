"""ЛР 10. Скриншоты страниц GitHub Actions для отчёта."""
import json
import subprocess

from playwright.sync_api import sync_playwright

REPO = "https://github.com/linux-src/kubsu-testing-lab10"
runs = json.loads(subprocess.check_output(
    ["gh", "run", "list", "-R", "linux-src/kubsu-testing-lab10", "-L", "3", "--json", "databaseId,conclusion"], text=True))
failed = next(r["databaseId"] for r in runs if r["conclusion"] == "failure")
passed = runs[0]["databaseId"]

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1400, "height": 850})
    for name, url in [("01_actions", REPO + "/actions"),
                      ("02_run_failed", f"{REPO}/actions/runs/{failed}/job/"),
                      ("03_run_passed", f"{REPO}/actions/runs/{passed}/job/")]:
        if url.endswith("/job/"):
            page.goto(url[:-5])
            page.wait_for_load_state("networkidle")
            page.locator("a[href*='/job/']").first.click()     # открыть job run_tests
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(3000)                        # упавший шаг GitHub раскрывает сам
        else:
            page.goto(url)
            page.wait_for_load_state("networkidle")
        page.screenshot(path=f"screens/{name}.png")
        print(name, page.url)
