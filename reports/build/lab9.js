const fs = require("fs");
const { Report } = require("./gost");
const L = "../../lab9/";

(async () => {
  const r = new Report({ number: 9, title: "Мониторинг базы данных в Grafana", out: "../Лаб_09_Grafana.docx" });

  r.structural("ВВЕДЕНИЕ");
  r.p("**Цель работы** – развернуть систему визуализации метрик Grafana в Docker, подключить к ней базу данных PostgreSQL и построить дашборд с графиками по SQL-запросам.");
  r.p("Grafana [1] – открытая платформа для мониторинга: она подключается к источникам данных (базам данных, системам метрик), выполняет запросы и показывает результаты в виде панелей – графиков, таблиц, индикаторов. В тестировании и эксплуатации ПО её используют, чтобы видеть состояние системы под нагрузкой и после изменений.");
  r.p("Задачи работы:");
  r.list([
    "поднять Grafana в Docker по файлу docker-compose.yaml;",
    "поднять PostgreSQL с базой StudentsDB из ЛР 6;",
    "добавить PostgreSQL как источник данных (Data source);",
    "создать дашборд и панели с запросами в текстовом режиме (Code);",
    "посмотреть метрики базы данных.",
  ]);

  r.section("1 Развёртывание Grafana и PostgreSQL");
  r.p(`Файл docker-compose.yaml из задания дополнен вторым сервисом – PostgreSQL 16 (листинг ${r.nextLst()}). Оба контейнера находятся в одной сети Docker Compose, поэтому Grafana обращается к базе по имени сервиса postgres, без host.docker.internal. Образ Grafana закреплён на версии 12.2.0, чтобы результат был воспроизводимым; устаревший ключ version из задания убран – современный Docker Compose [2] его не требует.`);
  r.listing("docker-compose.yaml", fs.readFileSync(L + "docker-compose.yaml", "utf8"));
  r.p("База StudentsDB создаётся автоматически при первом запуске: файл TestDB.sql из репозитория ЛР 6 кладётся в папку initdb, которую образ postgres выполняет при инициализации. В скрипте была одна несовместимость: база создавалась с Windows-локалью `LOCALE = 'Russian_Russia.1251'`, которой нет в Linux-контейнере; этот параметр удалён, кодировка UTF8 оставлена.");
  r.p("Запуск – командой `docker compose up -d` в папке lab9. Состояние контейнеров после запуска:");
  r.listing("docker compose ps", fs.readFileSync(L + "compose_ps.txt", "utf8"));
  r.p("Проверка базы: `docker compose exec postgres psql -U postgres -d StudentsDB -c \"select * from specialities\"` возвращает 4 специальности (ФИИТ, ПИ, ПМИ, test2), представление v1 – 13 групп.");

  r.section("2 Вход и подключение источника данных");
  r.p(`Grafana открывается по адресу http://127.0.0.1:3000 (рисунок ${r.nextFig()}). Пароль администратора задан переменной окружения GF_SECURITY_ADMIN_PASSWORD=admin, поэтому вход – admin / admin.`);
  r.figure(L + "screens/01_login.png", "Страница входа Grafana", 14);
  r.p("Источник данных добавляется в разделе Connections → Data sources → Add data source → PostgreSQL. Параметры подключения:");
  r.list([
    "Host URL – `postgres:5432` (имя сервиса в compose);",
    "Database name – `StudentsDB`, User – `postgres`, Password – `123` (как в приложении ЛР 6);",
    "TLS/SSL Mode – disable (соединение внутри сети Docker).",
  ]);
  r.p(`Чтобы настройку можно было повторить одной командой, она выполнена через HTTP API Grafana скриптом setup_grafana.py (приложение А) – это те же действия, что и в веб-интерфейсе. Кнопка Save & test подтверждает подключение сообщением «Database Connection OK» (рисунок ${r.nextFig()}).`);
  r.figure(L + "screens/03_datasource.png", "Источник данных StudentsDB: подключение проверено", 14);

  r.section("3 Дашборд с метриками");
  r.p(`Создан дашборд «ЛР 9 — StudentsDB» из шести панелей. Для каждой панели запрос написан вручную в текстовом режиме Code вместо визуального построителя Builder. Запросы приведены в таблице ${r.nextTab()}.`);
  r.table("Панели дашборда и их SQL-запросы", ["Панель", "Тип", "SQL-запрос"], [
    ["Группы по специальностям", "Bar chart", "SELECT specialtycode, count(*) FROM v1 GROUP BY specialtycode ORDER BY 2 DESC"],
    ["Наборы по годам", "Bar chart", "SELECT setyear::text, count(*) FROM sets GROUP BY setyear ORDER BY setyear"],
    ["Размер базы", "Stat", "SELECT pg_database_size('StudentsDB')"],
    ["Записей в таблицах", "Stat", "SELECT (SELECT count(*) FROM specialities), (SELECT count(*) FROM sets), (SELECT count(*) FROM groups)"],
    ["Активность СУБД", "Table", "SELECT numbackends, xact_commit, xact_rollback, tup_returned, tup_inserted, tup_updated, tup_deleted FROM pg_stat_database WHERE datname = 'StudentsDB'"],
    ["Содержимое view v1", "Table", "SELECT * FROM v1 ORDER BY setyear, groupname"],
  ], [4.0, 2.3, 10.2], { size: 20 });
  r.p("Первые две панели показывают данные предметной области, остальные – метрики самой СУБД: размер базы на диске, число записей и статистику из системного представления pg_stat_database [3] – число подключений, подтверждённых и отменённых транзакций, прочитанных, вставленных, обновлённых и удалённых строк. Дашборд обновляется каждые 10 секунд, поэтому изменения в базе (например, после автотеста ЛР 6) сразу видны на панелях.");
  r.p(`Готовый дашборд – на рисунке ${r.nextFig()}, редактор панели с запросом в режиме Code – на рисунке ${r.nextFig() + 1}.`);
  r.figure(L + "screens/04_dashboard.png", "Дашборд «ЛР 9 — StudentsDB»", 16);
  r.figure(L + "screens/05_panel_code.png", "Редактирование панели: SQL-запрос в режиме Code", 16);
  r.p("По дашборду видно: больше всего групп у специальности ФИИТ (8), у ПМИ – 3, у ПИ – 2; наборы есть за 2015, 2016, 2018, 2019 и 2020 годы; размер базы – 7,69 МиБ; в момент снимка было 3 подключения и 96 подтверждённых транзакций, откатов не было.");

  r.structural("ЗАКЛЮЧЕНИЕ");
  r.p("В Docker развёрнуты Grafana 12.2.0 и PostgreSQL 16 с учебной базой StudentsDB. Источник данных подключён и проверен, построен дашборд из шести панелей на SQL-запросах в текстовом режиме: данные предметной области и метрики СУБД из pg_stat_database.");
  r.p("Grafana позволяет без программирования интерфейса наблюдать за состоянием базы данных и приложения. В тестировании это полезно для контроля системы во время нагрузочных и автотестов: рост числа транзакций, откаты, увеличение размера базы сразу видны на графиках.");

  r.sources([
    "Grafana documentation // Grafana Labs. – URL: https://grafana.com/docs/grafana/latest/ (дата обращения: 27.10.2026).",
    "Docker Compose overview // Docker Docs. – URL: https://docs.docker.com/compose/ (дата обращения: 27.10.2026).",
    "PostgreSQL 16 Documentation. 27.2. The Cumulative Statistics System. – URL: https://www.postgresql.org/docs/16/monitoring-stats.html (дата обращения: 27.10.2026).",
  ]);

  r.appendixStart("Скрипт настройки Grafana");
  r.listing("setup_grafana.py", fs.readFileSync(L + "setup_grafana.py", "utf8"), { size: 18 });
  await r.save();
})();
