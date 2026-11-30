"""ЛР 6, задание 2. Автотест приложения Graph (C# WinForms) с помощью pyautogui.
Запуск: ./run_in_xvfb.sh autotest_graph.py
"""

import os
import subprocess
import time
from pathlib import Path

import pyautogui
from PIL import ImageChops
from Xlib import Xatom, display

pyautogui.PAUSE = 0.1
WORK = Path(os.environ.get("LAB6_WORK_DIR", "work"))  # в контейнере — /w/work
passed = failed = 0


def check(name, actual, expected):
    global passed, failed
    ok = actual == expected
    passed += ok
    failed += not ok
    print(
        f"{'PASS' if ok else 'FAIL'}: {name}: {actual}"
        + ("" if ok else f" (ожидали {expected})")
    )


# ---------------------------------------------------------------- поиск элементов
def geometry(wid):
    info = subprocess.check_output(["xwininfo", "-id", wid], text=True)
    return tuple(
        int(info.split(k)[1].split()[0])
        for k in (
            "Absolute upper-left X:",
            "Absolute upper-left Y:",
            "Width:",
            "Height:",
        )
    )


def title(wid):
    return subprocess.run(
        ["xdotool", "getwindowname", wid], capture_output=True, text=True
    ).stdout.strip()


def find_id(name, timeout=30):
    """Окно элемента формы по его подписи.
    xdotool search не сравнивает кириллические заголовки, поэтому перебираем окна и читаем имя сами."""
    start = time.time()
    while time.time() - start < timeout:
        for w in subprocess.check_output(
            ["xdotool", "search", "--onlyvisible", "--name", ""], text=True
        ).split():
            if title(w) == name:
                return w
        time.sleep(1)
    raise TimeoutError(f"не найден элемент «{name}»")


def find(name, timeout=30):
    """Элемент формы по его подписи → (x, y, ширина, высота) на экране."""
    return geometry(find_id(name, timeout))


def activate_graph(button_id):
    """Поднять окно Graph и получить его элементы, игнорируя соседние окна рабочего стола."""
    connection = display.Display()
    try:
        root = connection.screen().root
        clients = root.get_full_property(connection.intern_atom("_NET_CLIENT_LIST"), Xatom.WINDOW)
        managed = set(clients.value) if clients else set()
        window = connection.create_resource_object("window", int(button_id))
        while window.id not in managed:
            if window.id == root.id:
                raise RuntimeError("Окно Graph не зарегистрировано в оконном менеджере")
            window = window.query_tree().parent
        subprocess.run(["xdotool", "windowactivate", "--sync", str(window.id)], check=True, timeout=10)
        controls = [window]
        for control in controls:
            controls.extend(control.query_tree().children)
        return {str(control.id) for control in controls}
    finally:
        connection.close()


def unnamed():
    """Видимые окна без подписи: сама форма, поле ввода, область рисования → {id: геометрия}."""
    out = subprocess.check_output(
        ["xdotool", "search", "--onlyvisible", "--name", "^$"], text=True
    ).split()
    return {w: geometry(w) for w in out if w in GRAPH_WINDOWS}


def center(g):
    return g[0] + g[2] // 2, g[1] + g[3] // 2


def canvas(x, y):
    """Точка области рисования pictureBox1 — в этих координатах заданы вершины в .grf.
    Приложение само прижимает вершины к краю области (Form1.cs, timer1_Tick: x, y ≤ размер − 17),
    поэтому вершины из файла, лежащие ниже края, рисуются выше, чем записано в файле."""
    x = min(x, CANVAS[2] - 17)
    y = min(y, CANVAS[3] - 17)
    return CANVAS[0] + x, CANVAS[1] + y


def shot(name):
    pyautogui.screenshot("screens/" + name)


# ---------------------------------------------------------------- действия
def paste(text):
    """Вставка через буфер обмена: так можно ввести любой текст (кириллица в Xvfb не печатается)."""
    subprocess.run(["xclip", "-selection", "clipboard"], input=text.encode())
    pyautogui.hotkey("ctrl", "a")
    pyautogui.hotkey("ctrl", "v")


def add_vertex(name, x, y, via=None):
    pyautogui.click(*center(NAME))
    paste(name)
    pyautogui.click(*center(ADD))
    time.sleep(0.4)
    # новая вершина появляется в центре области рисования — перетаскиваем её на место;
    # паузы нужны, чтобы приложение успело обработать движение до отпускания кнопки
    pyautogui.moveTo(*CENTER)
    pyautogui.mouseDown()
    time.sleep(
        0.4
    )  # иначе Mono может обработать нажатие, когда курсор уже над соседней вершиной
    if via:  # обходной путь: приложение расталкивает вершины ближе 42 px (timer1_Tick)
        pyautogui.moveTo(*canvas(*via), duration=0.4)
    pyautogui.moveTo(*canvas(x, y), duration=0.5)
    time.sleep(0.3)
    pyautogui.mouseUp()
    time.sleep(0.3)


def add_edge(a, b):
    pyautogui.moveTo(*canvas(*a))
    pyautogui.mouseDown(button="right")
    time.sleep(0.4)
    pyautogui.moveTo(*canvas(*b), duration=0.5)
    time.sleep(0.3)
    pyautogui.mouseUp(button="right")
    time.sleep(0.3)


def set_directed(flag):
    global directed
    if flag != directed:
        pyautogui.click(
            DIRECTED[0] + 8, DIRECTED[1] + DIRECTED[3] // 2
        )  # квадратик галочки
        directed = flag


def vertex_present(x, y):
    """Есть ли вершина: на левом краю круга (диаметр 32) должен быть чёрный контур.
    Смотрим полоску в несколько пикселей; зелёные рёбра (G = 128) за контур не считаются."""
    img = pyautogui.screenshot()
    cx, cy = canvas(x, y)
    return any(max(img.getpixel((cx - dx, cy))) < 90 for dx in range(13, 20))


def start_traversal(mode):
    pyautogui.click(*center(find(mode)))
    pyautogui.click(*center(RUN))
    time.sleep(1.5)


def wait_traversal_end(timeout=120):
    """Обход закончен, когда подпись кнопки «Стоп» снова стала «Обход графа» (её читаем у окна кнопки)."""
    start = time.time()
    while time.time() - start < timeout:
        if title(RUN_ID) == "Обход графа":
            return time.time() - start
        time.sleep(0.5)
    raise TimeoutError("обход не закончился")


def file_dialog(button, path, shot_name=None):
    pyautogui.click(*center(find(button)))
    time.sleep(3)  # стандартный диалог Mono; поле имени файла сразу в фокусе
    if shot_name:
        shot(shot_name)
    paste(path)  # путь внутри контейнера
    pyautogui.press("enter")
    time.sleep(2)


def read_grf(path):
    """Файл .grf, строка: id,x,y,смежные id через ;,имя  →  {id: (x, y, имя, [id смежных])}"""
    rows = [
        line.split(",")
        for line in Path(path).read_text(encoding="utf-8-sig").splitlines()
        if line
    ]
    return {
        r[0]: (int(r[1]), int(r[2]), r[4], [e for e in r[3].split(";") if e])
        for r in rows
    }


def edge_names(g):
    """Рёбра графа как пары имён (у графов 1а и 1б имена вершин совпадают, поэтому сравниваем списки)."""
    return sorted((g[a][2], g[b][2]) for a in g for b in g[a][3])


def by_name(g, name):
    return next(v for v in g.values() if v[2] == name)


# ================================================================ сценарий
for f in ("graf1.grf", "graf_final.grf"):
    (WORK / f).unlink(missing_ok=True)
subprocess.Popen(
    ["./run_app.sh", "Graph.exe"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)
add_id = find_id("Добавить вершину", timeout=60)
GRAPH_WINDOWS = activate_graph(add_id)
ADD = geometry(add_id)
NAME = next(
    g
    for g in unnamed().values()
    if abs(g[1] - ADD[1]) < 6 and g[0] > ADD[0] + ADD[2] and g[2] < 150
)
DIRECTED = find("Ориентированные рёбра")
RUN_ID = find_id("Обход графа")
RUN = geometry(RUN_ID)
CANVAS = max(
    (g for g in unnamed().values() if g[1] > ADD[1] + ADD[3] and g[2] < 1100),
    key=lambda g: g[2] * g[3],
)
directed = False
print("Область рисования:", CANVAS)

# центр области рисования (там появляются новые вершины) находим один раз по пробной вершине
before = pyautogui.screenshot()
pyautogui.click(*center(ADD))
time.sleep(0.6)
box = (
    ImageChops.difference(before, pyautogui.screenshot())
    .crop((CANVAS[0], CANVAS[1], CANVAS[0] + CANVAS[2], CANVAS[1] + CANVAS[3]))
    .getbbox()
)
CENTER = canvas((box[0] + box[2]) // 2, (box[1] + box[3]) // 2)
pyautogui.middleClick(*CENTER)  # удаляем пробную вершину
time.sleep(0.5)
print("Центр области рисования:", CENTER)

# --- 1. Построить 2 графа (рисунок 1а — неориентированный, 1б — ориентированный)
A = {"1": (80, 60), "2": (230, 60), "3": (330, 140), "4": (80, 220), "5": (230, 220)}
A_EDGES = [("1", "2"), ("1", "3"), ("2", "4"), ("3", "5"), ("2", "3"), ("4", "5")]
B = {"1": (500, 50), "2": (680, 50), "3": (450, 150), "4": (620, 240), "5": (760, 170)}
B_EDGES = [
    ("1", "2"),
    ("1", "3"),
    ("2", "1"),
    ("3", "2"),
    ("4", "3"),
    ("4", "5"),
    ("5", "2"),
    ("5", "4"),
]
for name, pos in A.items():
    add_vertex(name, *pos)
for a, b in A_EDGES:
    add_edge(A[a], A[b])
set_directed(True)
for name, pos in B.items():
    add_vertex(name, *pos)
for a, b in B_EDGES:
    add_edge(B[a], B[b])
shot("graph_01_built.png")

# --- 2. Обход в ширину до конца
start_traversal("BFS")
time.sleep(2)
shot("graph_02_bfs_running.png")
print(f"BFS закончился через {wait_traversal_end():.1f} с")

# --- 3. Обход в глубину, остановить через 5 с
start_traversal("DFS")
time.sleep(5 - 1.5)
shot("graph_03_dfs_5s.png")
pyautogui.click(*center(RUN))  # «Стоп»
time.sleep(1)
check("DFS остановлен (кнопка снова «Обход графа»)", title(RUN_ID), "Обход графа")

# --- 4. Сохранить в graf1.grf и проверить файл
file_dialog("Сохранить", "/w/work/graf1.grf", "graph_dialog_save.png")
saved = read_grf(WORK / "graf1.grf") if (WORK / "graf1.grf").exists() else {}
check("вершин в graf1.grf", len(saved), 10)
expected = sorted([(a, b) for a, b in A_EDGES] + [(b, a) for a, b in A_EDGES] + B_EDGES)
check("рёбра в graf1.grf (у графов 1а и 1б имена 1–5)", edge_names(saved), expected)

# --- 5. Загрузить 1.grf, DFS и остановить через 6 с
file_dialog("Загрузить", "/w/work/1.grf")
g1 = read_grf(WORK / "1.grf")
check(
    "все 27 вершин 1.grf на экране",
    all(vertex_present(x, y) for x, y, _, _ in g1.values()),
    True,
)
shot("graph_04_loaded_1grf.png")
start_traversal("DFS")
time.sleep(6 - 1.5)
shot("graph_05_dfs_6s.png")
pyautogui.click(*center(RUN))
time.sleep(1)

# --- 6. Удалить вершины 3, 12, 18, 20
DELETE = ("3", "12", "18", "20")
for v in DELETE:
    pyautogui.middleClick(*canvas(*by_name(g1, v)[:2]))
    time.sleep(0.4)
check(
    "вершины 3, 12, 18, 20 удалены",
    [vertex_present(*by_name(g1, v)[:2]) for v in DELETE],
    [False] * 4,
)
check(
    "остальные 23 вершины на месте",
    all(vertex_present(x, y) for x, y, n, _ in g1.values() if n not in DELETE),
    True,
)
shot("graph_06_deleted.png")

# --- 7. BFS до конца
start_traversal("BFS")
time.sleep(2)
shot("graph_07_bfs_after_delete.png")
print(f"BFS закончился через {wait_traversal_end():.1f} с")

# --- 8. Загрузить graf1.grf и построить рядом граф с именами вершин (рисунок 2)
file_dialog("Загрузить", "/w/work/graf1.grf")
check(
    "graf1.grf загружен: вершины на месте",
    all(vertex_present(x, y) for x, y, _, _ in saved.values()),
    True,
)
set_directed(True)
# свободное место под графами 1а и 1б — нижняя полоса области рисования.
# Приложение расталкивает вершины, оказавшиеся ближе 42 px (timer1_Tick), поэтому новую вершину тащим
# сначала вниз в свободную полосу (точка WAY), а ставим от дальних к ближним — путь не задевает соседей.
WAY = (492, 320)
C = {
    "Samuel": (900, 300),
    "Ann": (790, 360),
    "Liz": (650, 350),
    "Sponge Bob": (540, 365),
    "John": (60, 340),
    "Ashot": (170, 295),
    "Beth": (290, 345),
    "Patrick": (410, 365),
}
C_EDGES = [
    ("John", "Ashot"),
    ("Ashot", "Beth"),
    ("Beth", "Ashot"),
    ("Samuel", "Ann"),
    ("Ann", "Liz"),
    ("Liz", "Ann"),
    ("Sponge Bob", "Liz"),
    ("Sponge Bob", "Ann"),
    ("Patrick", "Sponge Bob"),
]
for name, pos in C.items():
    add_vertex(name, *pos, via=WAY)
    moved = [v[2] for v in saved.values() if not vertex_present(v[0], v[1])]
    if moved:
        print(f"после «{name}» не на месте вершины графа 1а/1б: {moved}")
check(
    "вершины графа с именами стоят на своих местах",
    [n for n, p in C.items() if not vertex_present(*p)],
    [],
)
for a, b in C_EDGES:
    add_edge(C[a], C[b])
shot("graph_08_final.png")

# проверка: сохраняем итог в отдельный файл и сравниваем граф с рисунком
file_dialog("Сохранить", "/w/work/graf_final.grf")
final = read_grf(WORK / "graf_final.grf") if (WORK / "graf_final.grf").exists() else {}
check("вершин в итоговом графе (10 + 8)", len(final), 18)
check(
    "графы 1а и 1б не сдвинулись",
    [v[:2] for k, v in sorted(final.items(), key=lambda kv: int(kv[0])) if int(k) < 10],
    [v[:2] for k, v in sorted(saved.items(), key=lambda kv: int(kv[0]))],
)
# поле имени ограничено 6 символами (textBox1.MaxLength = 6): «Patrick» и «Sponge Bob» обрезаются
short = lambda n: n[:6]
check(
    "имена урезаны до 6 символов (MaxLength = 6)",
    sorted(v[2] for v in final.values() if v[2] in map(short, C)),
    sorted(map(short, C)),
)
check(
    "дуги графа с именами",
    [e for e in edge_names(final) if e[0] in map(short, C)],
    sorted((short(a), short(b)) for a, b in C_EDGES),
)

subprocess.run(["docker", "stop", os.environ.get("LAB6_APP_CONTAINER", "lab6-graph")],
               stdout=subprocess.DEVNULL)
print(f"Итого проверок: {passed + failed}, пройдено: {passed}, не пройдено: {failed}")
raise SystemExit(failed != 0)
