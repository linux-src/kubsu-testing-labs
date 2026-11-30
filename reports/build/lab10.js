const fs = require("fs");
const { Report } = require("./gost");
const L = "../../lab10/";
const A = L + "app/";

// лог шага из gh run view --log без служебных строк окружения и цветовых кодов
function cleanLog(file) {
  return fs.readFileSync(L + file, "utf8").split("\n")
    .map((l) => l.replace(/\x1b\[[0-9;]*m/g, "").replace(/\^\[\[[0-9;]*m/g, ""))
    .filter((l) => l && !/shell:|env:|Location|ROOT_DIR|PKG_CONFIG|LD_LIBRARY|##\[/.test(l))
    .map((l) => l.replace(/^(Run tests|Tests report) \| /, ""))
    .join("\n");
}
const runs = fs.readdirSync(L).filter((f) => f.startsWith("logs_run_")).sort();
const [runOk1, runFail, runOk2] = runs; // id прогонов растут со временем

(async () => {
  const r = new Report({ number: 10, title: "Автотесты в GitHub Actions", out: "../Лаб_10_GitHub_Actions.docx" });

  r.structural("ВВЕДЕНИЕ");
  r.p("**Цель работы** – настроить непрерывную интеграцию (CI): автотесты должны запускаться автоматически каждый раз, когда новая версия приложения отправляется в репозиторий.");
  r.p("GitHub Actions [1] – встроенная в GitHub система CI/CD. Сценарий (workflow) описывается YAML-файлом в папке .github/workflows репозитория; по событию (например, push) GitHub выделяет виртуальную машину, выполняет шаги сценария и показывает результат – зелёную галочку или красный крестик – прямо у коммита.");
  r.p("Задачи работы:");
  r.list([
    "взять за основу пример приложения на FastAPI с тестами из репозитория преподавателя [2];",
    "создать свой репозиторий и настроить workflow, запускающий тесты при каждом push;",
    "показать запуск тестов: успешный, упавший из-за ошибки в коде и снова успешный после исправления.",
  ]);

  r.section("1 Приложение и тесты");
  r.p(`Приложение (листинг ${r.nextLst()}) – веб-API на FastAPI [3] с несколькими маршрутами: главная HTML-страница, /hello, /about, пользователь по id, пользователь по параметрам name и age, сумма двух чисел и /notfound с кодом 404. По сравнению с примером добавлены типы параметров (int, float): FastAPI сам проверяет их и при ошибке отвечает кодом 422.`);
  r.listing("main.py", fs.readFileSync(A + "main.py", "utf8"));
  r.p(`Тесты (листинг ${r.nextLst()}) написаны на unittest. Объект TestClient вызывает приложение напрямую, без запуска сервера, поэтому тесты быстрые и не требуют сети. Проверяются коды ответов и JSON, в том числе негативные случаи: id не число и отсутствующий параметр.`);
  r.listing("tests.py", fs.readFileSync(A + "tests.py", "utf8"), { size: 19 });
  r.p("Зависимости закреплены в requirements.txt: fastapi 0.120.4, httpx 0.28.1 (нужен TestClient), uvicorn 0.38.0. Перед отправкой на GitHub тесты запущены локально командой `coverage run -m unittest -v tests.py` – 9 тестов, OK.");

  r.section("2 Настройка GitHub Actions");
  r.p(`Workflow (листинг ${r.nextLst()}) запускается на push в любую ветку и на pull request. Задача run_tests выполняется на виртуальной машине ubuntu-latest:`);
  r.listing(".github/workflows/test_on_push.yaml", fs.readFileSync(A + ".github/workflows/test_on_push.yaml", "utf8"));
  r.numbered([
    "actions/checkout скачивает код репозитория;",
    "actions/setup-python ставит Python 3.12;",
    "устанавливаются зависимости и coverage;",
    "тесты запускаются под coverage – если хотя бы один тест упал, команда возвращает ненулевой код и весь запуск помечается как неудачный;",
    "coverage report выводит покрытие кода тестами.",
  ]);
  r.p("По сравнению с примером обновлены версии действий (checkout@v4, setup-python@v5 вместо @master и @v1) и убрано условие на теги, а файл requirements.txt пересохранён в UTF-8 – в примере он был в UTF-16 и pip не смог бы его прочитать.");
  r.p("Репозиторий: https://github.com/linux-src/kubsu-testing-lab10 (публичный).");

  r.section("3 Запуски тестов");
  r.p(`Для демонстрации сделаны три коммита (рисунок ${r.nextFig()}):`);
  r.numbered([
    "«Add FastAPI app with unit tests and GitHub Actions workflow» – приложение, тесты и workflow; запуск успешен;",
    "«Add multiply endpoint» – добавлен маршрут /multiply и тест к нему; в коде специально допущена ошибка: вместо a * b возвращается a + b. Запуск упал;",
    "«Fix multiply endpoint» – ошибка исправлена, запуск снова успешен.",
  ]);
  r.figure(L + "screens/01_actions.png", "Вкладка Actions: три запуска workflow tests", 16);
  r.p(`На странице упавшего запуска (рисунок ${r.nextFig()}) видно, что упал шаг Run tests, а шаг Tests report пропущен. Лог шага (листинг ${r.nextLst()}) показывает причину: тест test_multiply ожидал 20, а получил 9,0.`);
  r.figure(L + "screens/02_run_failed.png", "Упавший запуск после коммита с ошибкой", 16);
  r.listing("лог шага Run tests упавшего запуска", cleanLog(runFail), { size: 18 });
  r.p(`После исправления все 10 тестов проходят, покрытие main.py – 100 % (рисунок ${r.nextFig()}, листинг ${r.nextLst()}). Каждый запуск занимает 16–24 секунды.`);
  r.figure(L + "screens/03_run_passed.png", "Успешный запуск после исправления", 16);
  r.listing("лог успешного запуска", cleanLog(runOk2), { size: 18 });

  r.structural("ЗАКЛЮЧЕНИЕ");
  r.p("Настроен автоматический запуск тестов в GitHub Actions: при каждом push GitHub поднимает чистую виртуальную машину Ubuntu, ставит зависимости, выполняет 10 автотестов и формирует отчёт о покрытии.");
  r.p("На примере трёх коммитов показано, как CI ловит регрессию: коммит с ошибкой в /multiply получил красный статус с понятной причиной в логе ещё до того, как кто-то запустил приложение вручную; исправление вернуло зелёный статус. Так ошибки обнаруживаются сразу после изменения кода, а не при сдаче или в эксплуатации.");

  r.sources([
    "GitHub Actions documentation // GitHub Docs. – URL: https://docs.github.com/en/actions (дата обращения: 27.10.2026).",
    "Mistral-war2ru. TestingTests : пример приложения для автотестов. – URL: https://github.com/Mistral-war2ru/TestingTests (дата обращения: 27.10.2026).",
    "FastAPI: Testing // FastAPI documentation. – URL: https://fastapi.tiangolo.com/tutorial/testing/ (дата обращения: 27.10.2026).",
  ]);
  await r.save();
})();
