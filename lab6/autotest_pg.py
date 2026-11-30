"""ЛР 6, задание 1. Автотест приложения PG Connect (C# WinForms, StudentsDB) инструментом из ЛР 5 — pyautogui.
Запуск: ./run_in_xvfb.sh autotest_pg.py   (база — контейнер lab9-postgres-1 из ЛР 9)
"""

import os
import subprocess
import time

import pyautogui

pyautogui.PAUSE = 0.15
S = 0.875  # масштаб форм Mono
PAGE = 5  # приложение показывает по 5 записей на странице
SHOTS = "screens/"
passed, failed = 0, 0


# ---------------------------------------------------------------- база (обратная связь)
def sql(query):
    out = subprocess.check_output(
        [
            "docker",
            "exec",
            os.environ.get("LAB6_POSTGRES_CONTAINER", "lab9-postgres-1"),
            "psql",
            "-U",
            "postgres",
            "-d",
            "StudentsDB",
            "-At",
            "-F",
            "|",
            "-c",
            query,
        ],
        text=True,
    )
    return [line.split("|") for line in out.strip().splitlines() if line]


def check(name, actual, expected):
    global passed, failed
    ok = actual == expected
    passed += ok
    failed += not ok
    print(
        f"{'PASS' if ok else 'FAIL'}: {name}: {actual}"
        + ("" if ok else f" (ожидали {expected})")
    )


def locate(table, pk, value):
    """Номер страницы и строки записи — тем же запросом, что и в приложении (без ORDER BY)."""
    ids = [r[0] for r in sql(f'select {pk} from public."{table}"')]
    i = ids.index(str(value))
    return i // PAGE, i % PAGE


# ---------------------------------------------------------------- окна
def window(title, timeout=20):
    """Ждём окно с заголовком title, активируем, возвращаем координаты левого верхнего угла клиентской области."""
    try:
        wid = subprocess.check_output(
            ["xdotool", "search", "--sync", "--onlyvisible", "--name", f"^{title}$"],
            text=True,
            timeout=timeout,
        ).split()[-1]
    except subprocess.TimeoutExpired:
        shot(
            "timeout_" + title + ".png"
        )  # для разбора: что было на экране, когда окно не появилось
        raise
    subprocess.run(
        ["xdotool", "windowactivate", "--sync", wid], stderr=subprocess.DEVNULL
    )
    info = subprocess.check_output(["xwininfo", "-id", wid], text=True)
    x = int(info.split("Absolute upper-left X:")[1].split()[0])
    y = int(info.split("Absolute upper-left Y:")[1].split()[0])
    time.sleep(0.8)
    return x, y


def click(win, x, y, w, h):
    """Клик в центр элемента: (x, y, w, h) — Location и Size из Designer.cs."""
    pyautogui.click(win[0] + round((x + w / 2) * S), win[1] + round((y + h / 2) * S))
    time.sleep(0.8)


def fill(win, field, text):
    """Клик в поле, выделить старый текст и вставить новый из буфера обмена."""
    click(win, *field)
    subprocess.run(["xclip", "-selection", "clipboard"], input=text.encode())
    pyautogui.press("end")
    pyautogui.hotkey("shift", "home")
    pyautogui.hotkey("ctrl", "v")
    time.sleep(0.3)


def select_row(win, row):
    """Клик по заголовку строки таблицы (выделяет строку целиком — нужно для update/delete)."""
    grid_x, grid_y = win[0] + round(12 * S), win[1] + round(12 * S)
    pyautogui.click(grid_x + 22, grid_y + 34 + 24 * row)
    time.sleep(0.6)


def go_to_page(win, page):
    # таблица запоминает текущую страницу, поэтому сначала возвращаемся на первую
    rows = max(
        int(sql(f"select count(*) from {t}")[0][0]) for t in ("specialities", "sets")
    )
    pages = -(-rows // PAGE) + 1
    for _ in range(pages):
        click(win, 276, 249, 24, 25)  # ссылка «<»
    for _ in range(page):
        click(win, 370, 249, 24, 25)  # ссылка «>»


def shot(name):
    pyautogui.screenshot(SHOTS + name)


# элементы форм (Location + Size из Designer.cs)
MAIN = {
    "specialities": (24, 29, 109, 28),
    "view": (218, 45, 109, 28),
    "sets": (24, 63, 109, 28),
}
CRUD = {
    "create": (12, 249, 75, 32),
    "update": (93, 249, 75, 32),
    "delete": (174, 249, 75, 32),
    "close": (687, 249, 75, 32),
}
SPECS = {
    "name": (90, 17, 298, 22),
    "code": (90, 46, 298, 22),
    "desc": (90, 74, 298, 22),
    "ok": (15, 123, 75, 23),
}
SETS = {
    "name": (85, 12, 496, 22),
    "year": (85, 41, 496, 22),
    "choose": (12, 114, 95, 23),
    "ok": (10, 175, 75, 23),
}


def open_table(button):
    main = window("PG Connect 2")
    click(main, *MAIN[button])
    return window("CRUD")


def select_record(table, pk, value, title="CRUD"):
    win = window(title)
    page, row = locate(table, pk, value)
    go_to_page(win, page)
    select_row(win, row)
    return win


# ================================================================ сценарий
subprocess.Popen(
    ["./run_app.sh", "PGConnect.exe"],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
window("PG Connect 2", timeout=60)
shot("pg_01_main.png")

# --- 1. Специальности: добавить 10 (4 ФИИТ, 3 ПМ, 3 ПМИ)
NEW = (
    [("ФИИТ", "Фундаментальная информатика и ИТ")] * 4
    + [("ПМ", "Прикладная математика")] * 3
    + [("ПМИ", "Прикладная математика и информатика")] * 3
)
before = int(sql("select count(*) from specialities")[0][0])
crud = open_table("specialities")
for i, (code, name) in enumerate(NEW, 1):
    click(window("CRUD"), *CRUD["create"])
    dlg = window("Specs")
    fill(dlg, SPECS["name"], f"{name} (автотест {i})")
    fill(dlg, SPECS["code"], code)
    fill(dlg, SPECS["desc"], "ЛР 6")
    if i == 1:
        shot("pg_02_specs_dialog.png")
    click(dlg, *SPECS["ok"])
added = sql(
    "select specialtyid, specialtycode from specialities where specialtyname like '%(автотест%' order by specialtyid"
)
check("добавлено специальностей", len(added), 10)
check(
    "всего специальностей",
    int(sql("select count(*) from specialities")[0][0]),
    before + 10,
)
check("коды новых", sorted(c for _, c in added), sorted(c for c, _ in NEW))

# --- 2. Изменить код у всех ПИ и ПМИ на ФКТиПМ
targets = [
    r[0]
    for r in sql(
        "select specialtyid from specialities where specialtycode in ('ПИ', 'ПМИ') order by specialtyid"
    )
]
for sid in targets:
    select_record("specialities", "specialtyid", sid)
    click(window("CRUD"), *CRUD["update"])
    dlg = window("Specs")
    fill(dlg, SPECS["code"], "ФКТиПМ")
    click(dlg, *SPECS["ok"])
check(
    "осталось ПИ/ПМИ",
    sql("select count(*) from specialities where specialtycode in ('ПИ', 'ПМИ')")[0][0],
    "0",
)
check(
    "стало ФКТиПМ",
    int(sql("select count(*) from specialities where specialtycode = 'ФКТиПМ'")[0][0]),
    len(targets),
)

# --- 3. Удалить первую и последнюю из добавленных ФИИТ
fiit = [
    r[0]
    for r in sql(
        "select specialtyid from specialities where specialtycode = 'ФИИТ' "
        "and specialtyname like '%(автотест%' order by specialtyid"
    )
]
for sid in (fiit[0], fiit[-1]):
    select_record("specialities", "specialtyid", sid)
    click(window("CRUD"), *CRUD["delete"])
check(
    "удалены первая и последняя ФИИТ",
    sql(
        f"select count(*) from specialities where specialtyid in ({fiit[0]}, {fiit[-1]})"
    )[0][0],
    "0",
)
check(
    "ФИИТ из автотеста осталось",
    sql(
        "select count(*) from specialities where specialtycode = 'ФИИТ' and specialtyname like '%(автотест%'"
    )[0][0],
    "2",
)
win = window("CRUD")
go_to_page(win, 0)
shot("pg_03_specialities.png")
click(win, *CRUD["close"])

# --- 4. Наборы
FIIT = sql(
    "select specialtyid from specialities where specialtycode = 'ФИИТ' order by specialtyid limit 1"
)[0][0]
FKT = sql(
    "select specialtyid from specialities where specialtycode = 'ФКТиПМ' order by specialtyid limit 1"
)[0][0]


def fill_set(name, year, spec_id):
    dlg = window("Sets")
    fill(dlg, SETS["name"], name)
    fill(dlg, SETS["year"], str(year))
    click(dlg, *SETS["choose"])  # «Выбрать» — открывается таблица специальностей
    select_record("specialities", "specialtyid", spec_id)
    click(window("CRUD"), *CRUD["close"])  # close запоминает выбранную строку
    if name == "ФИИТ-22":
        shot("pg_04_sets_dialog.png")
    click(window("Sets"), *SETS["ok"])


open_table("sets")
for name, year, spec in [
    ("ФИИТ-22", 2022, FIIT),
    ("ФИИТ-23", 2023, FIIT),
    ("ФИИТ-25", 2025, FIIT),
    ("ФКТиПМ-20", 2020, FKT),
    ("ФКТиПМ-22", 2022, FKT),
]:
    click(window("CRUD"), *CRUD["create"])
    fill_set(name, year, spec)
rows = sql(
    "select setname, setyear, specialtyid from sets where setname in "
    "('ФИИТ-22', 'ФИИТ-23', 'ФИИТ-25', 'ФКТиПМ-20', 'ФКТиПМ-22') order by setid"
)
check("добавлено наборов", len(rows), 5)
check(
    "наборы",
    [tuple(r) for r in rows],
    [
        ("ФИИТ-22", "2022", FIIT),
        ("ФИИТ-23", "2023", FIIT),
        ("ФИИТ-25", "2025", FIIT),
        ("ФКТиПМ-20", "2020", FKT),
        ("ФКТиПМ-22", "2022", FKT),
    ],
)

# изменить набор 2020 года (ФКТиПМ-20) на 2024 и перенести на ФИИТ
sid = sql("select setid from sets where setname = 'ФКТиПМ-20'")[0][0]
select_record("sets", "setid", sid)
click(window("CRUD"), *CRUD["update"])
fill_set("ФИИТ-24", 2024, FIIT)
check(
    "набор 2020 → 2024, ФИИТ",
    sql(f"select setname, setyear, specialtyid from sets where setid = {sid}")[0],
    ["ФИИТ-24", "2024", FIIT],
)

# удалить наборы 2022 года
for sid in [
    r[0] for r in sql("select setid from sets where setyear = 2022 order by setid")
]:
    select_record("sets", "setid", sid)
    click(window("CRUD"), *CRUD["delete"])
check(
    "наборов 2022 года",
    sql("select count(*) from sets where setyear = 2022")[0][0],
    "0",
)
win = window("CRUD")
go_to_page(win, 1)
shot("pg_05_sets.png")
click(win, *CRUD["close"])

# --- 5. Открыть view
open_table("view")
shot("pg_06_view.png")
check("строк во view v1", int(sql("select count(*) from v1")[0][0]), 13)

subprocess.run(["docker", "stop", os.environ.get("LAB6_APP_CONTAINER", "lab6-pgconnect")],
               stdout=subprocess.DEVNULL)
print(f"Итого проверок: {passed + failed}, пройдено: {passed}, не пройдено: {failed}")
raise SystemExit(failed != 0)
