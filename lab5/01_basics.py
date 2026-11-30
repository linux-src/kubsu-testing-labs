"""ЛР 5, пример 1. Базовые функции pyautogui: экран, мышь, клавиатура, скриншоты."""
import pyautogui

pyautogui.PAUSE = 0.2        # пауза после каждого действия
pyautogui.FAILSAFE = True    # увести мышь в левый верхний угол — аварийная остановка скрипта

# --- экран и мышь ---
width, height = pyautogui.size()
print("Размер экрана:", width, "x", height)

pyautogui.moveTo(width // 2, height // 2, duration=0.5)     # плавно в центр
print("Курсор в центре:", pyautogui.position())
pyautogui.moveRel(100, 50, duration=0.3)                    # смещение относительно текущей точки
print("Курсор после смещения:", pyautogui.position())
assert pyautogui.position() == (width // 2 + 100, height // 2 + 50)

# --- клавиатура (печатает туда, где сейчас фокус) ---
print("Функции клавиатуры: write('text'), press('enter'), hotkey('ctrl', 's')")
print("Пример названий клавиш:", pyautogui.KEYBOARD_KEYS[:10])

# --- скриншоты ---
shot = pyautogui.screenshot("screens/01_basics.png")
print("Скриншот:", shot.size, "цвет пикселя (10, 10):", shot.getpixel((10, 10)))
