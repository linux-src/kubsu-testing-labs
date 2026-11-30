#!/usr/bin/env bash
# GUI JMeter на виртуальном экране :98 (чтобы снять скриншоты листенеров)
cd "$(dirname "$0")"
export DISPLAY=:98
Xvfb :98 -screen 0 1400x900x24 -ac >/dev/null 2>&1 & X=$!
sleep 1; metacity --replace >/dev/null 2>&1 & sleep 1
trap 'kill $X 2>/dev/null' EXIT
../.venv/bin/python gui_screens.py "$@"
