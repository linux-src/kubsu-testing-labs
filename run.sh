#!/usr/bin/env bash
# Запуск лабораторных через VS Code или из терминала.
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
python="$root/.venv/bin/python"

if [[ ${1:-} == setup ]]; then
    python3 -m venv .venv
    "$python" -m pip install -r requirements.txt
    "$python" -m playwright install chromium
    (cd lab4 && npm ci && npx --no-install playwright install chromium)
    exit
fi

if [[ ! -x "$python" ]]; then
    echo "Сначала выполните ./run.sh setup" >&2
    exit 1
fi

require_display() {
    if [[ -z "${DISPLAY:-}" ]]; then
        echo "Откройте VS Code на рабочем столе, чтобы запустить GUI-автотест." >&2
        exit 1
    fi
}

case "${1:-}" in
    lab1|lab2|lab3)
        cd "$1"
        script=check_snippets.py
        [[ "$1" != lab1 ]] || script=check_games.py
        exec "$python" -u "$script"
        ;;
    lab4)
        cd lab4
        if [[ ! -x node_modules/.bin/playwright ]]; then npm ci; fi
        exec npx --no-install playwright test "${@:2}"
        ;;
    lab5)
        require_display
        cd lab5
        for script in 01_basics.py 02_xed_autotest.py 03_calculator_autotest.py; do
            if [[ "$script" == 02_xed_autotest.py ]]; then
                dbus-run-session -- "$python" -u "$script"
            else
                "$python" -u "$script"
            fi
        done
        ;;
    lab6-graph|lab6-pg)
        require_display
        cd lab6
        if [[ ! -f build/Graph.exe || ! -f build/PGConnect.exe ]]; then ./build.sh; fi
        script=autotest_graph.py
        export LAB6_APP_CONTAINER="kubsu-testing-$1-$$"
        database=""
        work=""
        cleanup() {
            docker stop "$LAB6_APP_CONTAINER" >/dev/null 2>&1 || true
            if [[ -n "$database" ]]; then docker stop "$database" >/dev/null 2>&1 || true; fi
            if [[ -n "$work" ]]; then rm -r -- "$work"; fi
        }
        trap cleanup EXIT
        trap 'exit 130' INT
        trap 'exit 143' TERM
        if [[ "$1" == lab6-pg ]]; then
            script=autotest_pg.py
            database="kubsu-testing-pg-$$"
            docker run -d --rm --name "$database" --network none \
                -e POSTGRES_PASSWORD=123 \
                --mount "type=bind,source=$root/lab9/initdb,target=/docker-entrypoint-initdb.d,readonly" \
                postgres:16 >/dev/null
            export LAB6_POSTGRES_CONTAINER="$database"
            export LAB6_DOCKER_NETWORK="container:$database"
            for attempt in {1..40}; do
                if docker exec "$database" pg_isready -h 127.0.0.1 -U postgres -d StudentsDB >/dev/null 2>&1; then break; fi
                sleep 1
            done
            docker exec -e PGPASSWORD=123 "$database" psql -h 127.0.0.1 -U postgres -d StudentsDB \
                -Atqc 'select 1 from specialities limit 1'
        else
            work="$(mktemp -d)"
            export LAB6_WORK_DIR="$work"
            cp work/1.grf "$work/"
        fi
        "$python" -u "$script"
        ;;
    lab7)
        cd lab7
        jmeter="${JMETER_HOME:-$HOME/Applications/apache-jmeter-5.6.3}/bin/jmeter"
        if [[ ! -x "$jmeter" ]]; then
            echo "Укажите каталог JMeter в JMETER_HOME" >&2
            exit 1
        fi
        port="${LAB7_PORT:-18007}"
        if [[ ! "$port" =~ ^[0-9]{1,5}$ ]] || (( 10#$port < 1 || 10#$port > 65535 )); then
            echo "LAB7_PORT должен быть числом от 1 до 65535" >&2
            exit 2
        fi
        if curl -fs --max-time 1 "http://127.0.0.1:$port/" >/dev/null; then
            echo "Порт $port занят. Задайте LAB7_PORT." >&2
            exit 1
        fi
        mkdir -p results
        result_dir="$(mktemp -d "$PWD/results/run.XXXXXX")"
        "$python" -m uvicorn main:app --host 127.0.0.1 --port "$port" >"$result_dir/server.log" 2>&1 &
        server=$!
        trap 'kill "$server" 2>/dev/null || true' EXIT
        trap 'exit 130' INT
        trap 'exit 143' TERM
        for attempt in {1..50}; do
            if ! kill -0 "$server" 2>/dev/null; then cat "$result_dir/server.log"; exit 1; fi
            if curl -fs --max-time 1 "http://127.0.0.1:$port/stats" >/dev/null; then break; fi
            sleep 0.2
        done
        curl -fs --max-time 1 "http://127.0.0.1:$port/stats" >/dev/null
        "$jmeter" -n -t load_test.jmx -l "$result_dir/local.jtl" -j "$result_dir/jmeter.log" \
            -Jhost=127.0.0.1 -Jport="$port" -Jprotocol=http -Jusers_api=1
        "$python" - "$result_dir/local.jtl" <<'PY'
import csv
import sys

with open(sys.argv[1], newline="") as file:
    rows = list(csv.DictReader(file))
if len(rows) != 1000 or any(row["success"] != "true" for row in rows):
    sys.exit(f"Прогон не прошёл: {len(rows)} запросов. См. {sys.argv[1]}")
print(f"1000 успешных запросов. Результаты: {sys.argv[1]}")
PY
        ;;
    lab8)
        cd lab8
        exec "$python" -u petri.py
        ;;
    lab9)
        cd lab9
        docker compose up -d
        for attempt in {1..60}; do
            if docker compose exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d StudentsDB >/dev/null 2>&1 \
                && curl -fs --max-time 1 http://127.0.0.1:3000/api/health >/dev/null; then
                exec "$python" -u setup_grafana.py
            fi
            sleep 1
        done
        echo "Grafana или PostgreSQL не запустились. Проверьте docker compose logs." >&2
        exit 1
        ;;
    lab9-stop)
        cd lab9
        exec docker compose stop
        ;;
    lab10)
        cd lab10/app
        exec "$python" -m unittest -v tests.py
        ;;
    *)
        echo "Запуск: ./run.sh lab1|lab2|lab3|lab4|lab5|lab6-graph|lab6-pg|lab7|lab8|lab9|lab9-stop|lab10|setup" >&2
        exit 2
        ;;
esac
