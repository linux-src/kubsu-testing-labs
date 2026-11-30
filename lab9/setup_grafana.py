"""ЛР 9. Настройка Grafana через её HTTP API: источник данных PostgreSQL и дашборд с SQL-запросами.
Те же действия можно сделать мышкой в веб-интерфейсе (Connections → Data sources → Add → PostgreSQL,
затем Dashboards → New → Add visualization → Code). Скрипт нужен, чтобы настройку можно было повторить."""
import json
import urllib.request
from base64 import b64encode

GRAFANA = "http://127.0.0.1:3000"
AUTH = "Basic " + b64encode(b"admin:admin").decode()


def api(method, path, body=None):
    req = urllib.request.Request(GRAFANA + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": AUTH, "Content-Type": "application/json"})
    with urllib.request.urlopen(req) as resp:
        return json.load(resp)


# --- 1. Источник данных: PostgreSQL в соседнем контейнере (имя хоста = имя сервиса в compose) ---
ds = {
    "name": "StudentsDB", "type": "grafana-postgresql-datasource", "access": "proxy",
    "url": "postgres:5432", "user": "postgres", "uid": "studentsdb",
    "jsonData": {"database": "StudentsDB", "sslmode": "disable", "postgresVersion": 1600},
    "secureJsonData": {"password": "123"},
}
existing = [d["uid"] for d in api("GET", "/api/datasources")]
if "studentsdb" not in existing:
    api("POST", "/api/datasources", ds)
print("Проверка источника:", api("GET", "/api/datasources/uid/studentsdb/health")["message"])


# --- 2. Дашборд: каждая панель — SQL-запрос в текстовом режиме (editorMode: code) ---
def panel(pid, title, kind, sql, x, y, w=12, h=8, fmt="table", unit=None):
    p = {"id": pid, "title": title, "type": kind, "gridPos": {"x": x, "y": y, "w": w, "h": h},
         "datasource": {"type": "grafana-postgresql-datasource", "uid": "studentsdb"},
         "targets": [{"refId": "A", "rawQuery": True, "editorMode": "code", "format": fmt, "rawSql": sql}]}
    if unit:
        p["fieldConfig"] = {"defaults": {"unit": unit}, "overrides": []}
    return p


panels = [
    panel(1, "Группы по специальностям", "barchart",
          "SELECT specialtycode AS \"Специальность\", count(*) AS \"Групп\"\nFROM v1\nGROUP BY specialtycode\nORDER BY 2 DESC", 0, 0),
    panel(2, "Наборы по годам", "barchart",
          "SELECT setyear::text AS \"Год\", count(*) AS \"Наборов\"\nFROM sets\nGROUP BY setyear\nORDER BY setyear", 12, 0),
    panel(3, "Размер базы", "stat", "SELECT pg_database_size('StudentsDB') AS \"Размер\"", 0, 8, w=6, unit="bytes"),
    panel(4, "Записей в таблицах", "stat",
          "SELECT (SELECT count(*) FROM specialities) AS \"Специальности\",\n"
          "       (SELECT count(*) FROM sets) AS \"Наборы\",\n       (SELECT count(*) FROM groups) AS \"Группы\"", 6, 8, w=6),
    panel(5, "Активность СУБД (pg_stat_database)", "table",
          "SELECT numbackends AS \"Подключений\", xact_commit AS \"Commit\", xact_rollback AS \"Rollback\",\n"
          "       tup_returned AS \"Строк прочитано\", tup_inserted AS \"Вставлено\",\n"
          "       tup_updated AS \"Обновлено\", tup_deleted AS \"Удалено\"\n"
          "FROM pg_stat_database WHERE datname = 'StudentsDB'", 12, 8),
    panel(6, "Содержимое view v1", "table", "SELECT * FROM v1 ORDER BY setyear, groupname", 0, 16, w=24, h=9),
]
dash = {"dashboard": {"uid": "lab9", "title": "ЛР 9 — StudentsDB", "panels": panels,
                      "time": {"from": "now-6h", "to": "now"}, "refresh": "10s", "schemaVersion": 39},
        "overwrite": True}
print("Дашборд:", GRAFANA + api("POST", "/api/dashboards/db", dash)["url"])
