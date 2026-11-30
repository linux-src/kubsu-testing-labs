#!/usr/bin/env bash
# Запуск собранного приложения под Mono в контейнере, окно выводится на дисплей $DISPLAY хоста.
set -euo pipefail
cd "$(dirname "$0")"
NAME="${LAB6_APP_CONTAINER:-lab6-$(basename "$1" .exe | tr A-Z a-z)}"
if [[ -z "${LAB6_APP_CONTAINER:-}" ]]; then
    docker rm -f "$NAME" >/dev/null 2>&1    # остаток ручного запуска
fi
work_mount=()
if [[ -n "${LAB6_WORK_DIR:-}" ]]; then
    work_mount=(--mount "type=bind,source=$LAB6_WORK_DIR,target=/w/work")
fi
auth_file="$(mktemp)"
trap 'rm -f -- "$auth_file"' EXIT
auth_mount=()
# Запись для текущего X11-дисплея передаётся приложению в отдельном файле.
xauth nlist "$DISPLAY" | sed 's/^..../ffff/' | xauth -f "$auth_file" nmerge -
if [[ -s "$auth_file" ]]; then
    auth_mount=(-e XAUTHORITY=/run/kubsu-lab6.Xauthority
        --mount "type=bind,source=$auth_file,target=/run/kubsu-lab6.Xauthority,readonly")
fi
docker run --rm --name "$NAME" --network "${LAB6_DOCKER_NETWORK:-host}" -u "$(id -u):$(id -g)" -e HOME=/tmp \
    -e DISPLAY="$DISPLAY" -v /tmp/.X11-unix:/tmp/.X11-unix -v /usr/share/fonts:/usr/share/fonts:ro \
    -v "$PWD":/w "${work_mount[@]}" "${auth_mount[@]}" -w /w/work mono:6.12 mono "/w/build/$1"
