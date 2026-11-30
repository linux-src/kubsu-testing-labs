#!/usr/bin/env bash
# Вернуть StudentsDB в исходное состояние (TestDB.sql из ЛР 9 / репозитория PG-connect).
set -e
docker exec lab9-postgres-1 psql -U postgres -q -c 'DROP DATABASE IF EXISTS "StudentsDB" WITH (FORCE)'
docker exec lab9-postgres-1 psql -U postgres -q -f /docker-entrypoint-initdb.d/TestDB.sql >/dev/null
echo "StudentsDB восстановлена"
