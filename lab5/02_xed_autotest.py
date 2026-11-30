"""ЛР 5, пример 2. Автотест текстового редактора xed:
открыть файл, напечатать текст, сохранить Ctrl+S и проверить, что он записан на диск.
pyautogui не видит элементы окна, поэтому результат проверяем по внешнему признаку — файлу."""
import subprocess
import time
from pathlib import Path
from tempfile import TemporaryDirectory

import pyautogui

pyautogui.PAUSE = 0.1
temp_dir = TemporaryDirectory(prefix="kubsu-lab5-")
FILE = Path(temp_dir.name) / "lab5_autotest.txt"
TEXT = "Hello from pyautogui!\nLab 5 autotest."

editor = subprocess.Popen(["xed", str(FILE)])
time.sleep(3)                                  # ждём, пока окно откроется

# Ищем окно по заголовку и активируем его (xdotool — утилита X11 для работы с окнами)
win = subprocess.check_output(["xdotool", "search", "--sync", "--name", FILE.name]).split()[0]
subprocess.run(["xdotool", "windowactivate", "--sync", win])

pyautogui.write(TEXT, interval=0.02)           # печатаем посимвольно, как человек
pyautogui.hotkey("ctrl", "s")                  # сохранить
time.sleep(1)
pyautogui.screenshot("screens/02_xed.png")

saved = FILE.read_text() if FILE.exists() else "<файл не создан>"
print("В файле:", repr(saved))
ok = saved.rstrip("\n") == TEXT
print("PASS" if ok else "FAIL")

pyautogui.hotkey("ctrl", "q")                  # закрыть редактор
editor.wait(timeout=5)
raise SystemExit(not ok)
