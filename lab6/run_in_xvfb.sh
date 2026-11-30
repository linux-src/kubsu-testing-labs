#!/usr/bin/env bash
# Запуск скрипта pyautogui на виртуальном экране Xvfb, чтобы автотест
# не трогал настоящую мышь и клавиатуру. Пример: ./run_in_xvfb.sh 02_xed_autotest.py
set -e
cd "$(dirname "$0")"
export DISPLAY=:99
Xvfb :99 -screen 0 1280x800x24 -ac &
XVFB=$!
sleep 1
metacity --replace >/dev/null 2>&1 &   # оконный менеджер: без него окна не получают фокус
sleep 1
trap 'kill $XVFB 2>/dev/null' EXIT
dbus-run-session -- ../.venv/bin/python "$@"
