"""ЛР 7. Скриншоты GUI JMeter: настройки элементов плана и листенеры Graph Results / Summary Report во время прогона.
Запуск на виртуальном экране: DISPLAY=:98, параметры прогона передаются аргументами JMeter."""
import subprocess
import sys
import time

import pyautogui

tag = sys.argv[1]                       # local или google
args = sys.argv[2:]
J = subprocess.Popen([f"{__import__('os').path.expanduser('~')}/Applications/apache-jmeter-5.6.3/bin/jmeter",
                      "-t", "load_test.jmx", *args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(25)


ROW0, STEP = 196, 22                    # строки дерева: корень плана y = 196, шаг 22 px


def row(i, name=None):
    """Клик по i-й видимой строке дерева (0 — сам план) и, если нужно, скриншот окна."""
    pyautogui.click(300, ROW0 + STEP * i)
    time.sleep(1.5)
    if name:
        pyautogui.screenshot(f"screens/jm_{name}.png", region=(141, 91, 1120, 720))


row(1)
pyautogui.press("right")                # раскрыть группу потоков (один раз)
time.sleep(1)
if tag == "local":
    row(1, "thread_group")
    row(2, "http_defaults")
    row(3, "random_age")
    row(4)
    pyautogui.press("right")            # раскрыть If-контроллер «ручка users»
    row(5, "request_users")
    graph = 7                           # после раскрытия строки сдвинулись на одну
else:
    graph = 6
row(graph)                              # Graph Results
pyautogui.hotkey("ctrl", "r")           # Run → Start
time.sleep(20 if tag == "local" else 130)
pyautogui.screenshot(f"screens/jm_graph_results_{tag}.png", region=(141, 91, 1120, 720))
row(graph + 1, f"summary_{tag}")        # Summary Report
J.terminate()
