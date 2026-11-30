# Тестирование и отладка программного обеспечения

Лабораторные работы №1–10 по дисциплине КубГУ. В папках `lab1`–`lab10` лежат исходники и материалы выполнения. В [tasks](tasks/) находятся задания, в [reports](reports/) — отчёты в PDF и DOCX.

## Оглавление

| Работа | Задание | Отчёт | Аргумент для `./run.sh` |
|---|---|---|---|
| [1. Селекторы XPath и CSS](lab1/) | [DOCX](tasks/Лаб_01.docx) | [PDF](reports/Лаб_01_Селекторы.pdf) · [DOCX](reports/Лаб_01_Селекторы.docx) | `lab1` |
| [2. Автотесты на JavaScript](lab2/) | [DOCX](tasks/Лаб_02.docx) | [PDF](reports/Лаб_02_Автотесты_JS.pdf) · [DOCX](reports/Лаб_02_Автотесты_JS.docx) | `lab2` |
| [3. UI Testing Playground](lab3/) | [DOCX](tasks/Лаб_03.docx) | [PDF](reports/Лаб_03_UI_Playground.pdf) · [DOCX](reports/Лаб_03_UI_Playground.docx) | `lab3` |
| [4. Сценарии SauceDemo в Playwright](lab4/) | [DOCX](tasks/Лаб_04.docx) | [PDF](reports/Лаб_04_SauceDemo.pdf) · [DOCX](reports/Лаб_04_SauceDemo.docx) | `lab4` |
| [5. Десктопные автотесты с PyAutoGUI](lab5/) | [DOCX](tasks/Лаб_05.docx) | [PDF](reports/Лаб_05_Десктоп.pdf) · [DOCX](reports/Лаб_05_Десктоп.docx) | `lab5` |
| [6. Автотесты C#-приложений Graph и PG Connect](lab6/) | [DOCX](tasks/Лаб_06.docx) | [PDF](reports/Лаб_06_Автотесты_CSharp.pdf) · [DOCX](reports/Лаб_06_Автотесты_CSharp.docx) | `lab6-graph` / `lab6-pg` |
| [7. Нагрузочное тестирование в JMeter](lab7/) | [DOCX](tasks/Лаб_07.docx) | [PDF](reports/Лаб_07_JMeter.pdf) · [DOCX](reports/Лаб_07_JMeter.docx) | `lab7` |
| [8. Анализ сетей Петри](lab8/) | [DOCX](tasks/Лаб_08.docx) | [PDF](reports/Лаб_08_Сети_Петри.pdf) · [DOCX](reports/Лаб_08_Сети_Петри.docx) | `lab8` |
| [9. Дашборд Grafana и PostgreSQL](lab9/) | [DOCX](tasks/Лаб_09.docx) | [PDF](reports/Лаб_09_Grafana.pdf) · [DOCX](reports/Лаб_09_Grafana.docx) | `lab9` |
| [10. Автотесты FastAPI в GitHub Actions](lab10/) | [DOCX](tasks/Лаб_10.docx) | [PDF](reports/Лаб_10_GitHub_Actions.pdf) · [DOCX](reports/Лаб_10_GitHub_Actions.docx) | `lab10` |

## Запуск

Для установки зависимостей нужны Python 3 с модулем venv и Node.js с npm. Команды запуска рассчитаны на Linux.

```bash
./run.sh setup
./run.sh lab4
./run.sh lab10
```

| Лабораторные | Как запускаются |
|---|---|
| 1–4 | Playwright открывает учебные сайты. В ЛР4 HTML-отчёт сохраняется в `lab4/playwright-report`. |
| 5–6 | Лабораторные открывают окна на текущем X11-дисплее VS Code. На время автотеста мышью и клавиатурой управляет PyAutoGUI. Для ЛР5 нужны xed, xcalc, xdotool, xclip и dbus-run-session. Для ЛР6 нужны Docker и xauth. Graph использует временную копию входного графа, а PG Connect — одноразовый PostgreSQL с учебными данными. |
| 7 | JMeter обращается к локальному FastAPI. По умолчанию JMeter запускается из `$HOME/Applications/apache-jmeter-5.6.3`, другой путь можно указать через `JMETER_HOME`. Результаты каждого прогона сохраняются отдельно в `lab7/results/run.*`. |
| 8 | Анализ сети Петри пишет результаты в `lab8/out`. |
| 9 | Docker Compose запускает Grafana и PostgreSQL, затем скрипт создаёт учебный дашборд. Чтобы выключить сервисы, используйте задачу **ЛР9: остановить Grafana и PostgreSQL**. |
| 10 | Тесты FastAPI работают через TestClient. Отдельная конфигурация F5 запускает сам сервер. |

## VS Code

Откройте корень репозитория в VS Code. **Ctrl+Shift+B** открывает список ЛР1–10, результат виден во встроенном терминале. Для отладки через **F5** выберите сценарий в панели «Запуск и отладка». Для ЛР1–3 сначала откройте нужный файл `check_games.py` или `check_snippets.py`.

Задача **Тестирование: установить зависимости** из `Tasks: Run Task` создаёт Python-окружение, ставит зависимости Playwright и Chromium. Для отладки Python в VS Code нужны расширения Python и Python Debugger.

## ЛР10 и GitHub Actions

Workflow [tests](.github/workflows/test_on_push.yaml) запускает тесты из [lab10/app](lab10/app/) при push и pull request в ветки. Скриншоты исходных прогонов лежат в [lab10/screens](lab10/screens/).
