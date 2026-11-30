"""ЛР 5, пример 3. Автотест калькулятора xcalc.
1) Выражения вводим с клавиатуры.
2) Одно выражение «нажимаем мышью»: кнопки ищем на экране по картинке (locateCenterOnScreen),
   потому что pyautogui не знает, где в окне кнопки, — он видит только пиксели.
Результат читаем так: клик по дисплею xcalc копирует число в выделение X11 (PRIMARY),
откуда его забирает утилита xclip. Это и есть обратная связь от приложения."""
import os
import subprocess
import time

import pyautogui

pyautogui.PAUSE = 0.1

instance = f"kubsu-lab5-{os.getpid()}"
calc = subprocess.Popen(["xcalc", "-name", instance])
# ждём, пока окно появится на экране, и делаем его активным
win = subprocess.check_output(
    ["xdotool", "search", "--sync", "--onlyvisible", "--classname", f"^{instance}$"],
    text=True,
    timeout=10,
).split()[0]
subprocess.run(["xdotool", "windowactivate", "--sync", win])
time.sleep(0.5)


def find_button(name):
    """Центр кнопки на экране по шаблону templates/btn_<name>.png."""
    # точное попиксельное сравнение; для нечёткого поиска (confidence=0.9) нужен OpenCV
    try:
        return pyautogui.locateCenterOnScreen(f"templates/btn_{name}.png")
    except pyautogui.ImageNotFoundException:
        pyautogui.screenshot("screens/03_not_found.png")
        raise RuntimeError(f"кнопка {name} не найдена на экране")


def read_display():
    """Клик по дисплею калькулятора → число в PRIMARY → читаем xclip."""
    ac = find_button("ac")                      # дисплей находится над кнопкой AC
    pyautogui.click(ac.x - 60, ac.y - 55)
    time.sleep(0.3)
    return subprocess.check_output(["xclip", "-o", "-selection", "primary"], text=True).strip()


def calculate_with_keyboard(expression):
    pyautogui.press("delete")                   # Delete в xcalc = AC, очистка
    pyautogui.write(expression + "=", interval=0.05)
    time.sleep(0.3)
    return read_display()


def calculate_with_mouse(buttons):
    pyautogui.click(find_button("ac"))
    pyautogui.moveTo(700, 700)
    for name in buttons:
        pyautogui.click(find_button(name))
        # кнопка под курсором подсвечивается рамкой и перестаёт совпадать с шаблоном — уводим мышь
        pyautogui.moveTo(700, 700)
    return read_display()


# Разделитель дробной части зависит от локали xcalc.
cases = [("keyboard", "12*34", "408"), ("keyboard", "2*2*2*2*2*2*2*2*2*2", "1024"),
         ("keyboard", "7-10", "-3"), ("mouse", ["1", "0", "0", "div", "8", "eq"], "12,5")]
passed = 0
for way, expr, expected in cases:
    actual = calculate_with_keyboard(expr) if way == "keyboard" else calculate_with_mouse(expr)
    shown = expr if way == "keyboard" else " ".join(expr)
    ok = actual.replace(",", ".") == expected.replace(",", ".")
    passed += ok
    print(f"{'PASS' if ok else 'FAIL'} [{way}] {shown} = {actual} (ожидали {expected})")

pyautogui.screenshot("screens/03_calculator.png")
calc.terminate()
print(f"Итого: {passed}/{len(cases)}")
raise SystemExit(passed != len(cases))
