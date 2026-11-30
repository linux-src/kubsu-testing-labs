const fs = require("fs");
const { Report } = require("./gost");
const L = "../../lab4/";

// журнал тест-кейса из reports/*.md → строки таблицы
function steps(file) {
  return fs.readFileSync(L + "reports/" + file, "utf8").split("\n")
    .filter((l) => /^\| \d+ \|/.test(l))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim().replace(/\*\*/g, "")))
    .map(([n, step, exp, act, t, st]) => [n, step, exp || "корзина пуста", act || "–", t.replace(".", ","), st]);
}
const summary = (file) => fs.readFileSync(L + "reports/" + file, "utf8").trim().split("\n").pop();
const W = [0.8, 3.3, 4.6, 4.6, 1.3, 1.6];
const H = ["№", "Шаг", "Ожидаемый результат", "Фактический результат", "Время, с", "Статус"];

(async () => {
  const r = new Report({ number: 4, title: "Автотесты интернет-магазина saucedemo.com", out: "../Лаб_04_SauceDemo.docx" });

  r.structural("ВВЕДЕНИЕ");
  r.p("**Цель работы** – автоматизировать проверку пользовательских сценариев интернет-магазина с помощью фреймворка Playwright, оформить результаты в виде тест-кейсов и найти дефекты, специально заложенные в учебный сайт.");
  r.p("Объект тестирования – демонстрационный магазин Swag Labs (saucedemo.com) [1]. На сайте несколько учётных записей с общим паролем secret_sauce; каждая ведёт себя по-своему: standard_user работает правильно, locked_out_user заблокирован, problem_user и error_user содержат ошибки, performance_glitch_user работает медленно.");
  r.p("Задачи работы:");
  r.list([
    "выполнить автотестами сценарии 1–5 из задания;",
    "после каждого сценария сбрасывать состояние кнопкой Reset App State;",
    "для problem_user и error_user составить тест-кейс-отчёт: ожидаемые результаты (поведение standard_user) и полученные результаты;",
    "сделать выводы о найденных дефектах.",
  ]);

  r.section("1 Инструменты и структура автотестов");
  r.p("Тесты написаны на JavaScript с использованием Playwright Test [2] – фреймворка и запускатора тестов (test runner) от Microsoft. Он сам запускает браузер Chromium, ждёт появления элементов перед действием, делает скриншоты и формирует HTML-отчёт. Запуск всех сценариев – командой `npx playwright test`.");
  r.p("Код разделён на два файла (приложение А):");
  r.list([
    "saucedemo.js – класс SauceDemo с действиями на сайте (вход, сортировка, добавление товара по позиции, корзина, оформление заказа, Reset App State, выход) и класс StepLog, который выполняет шаг, сравнивает фактический результат с ожидаемым, замеряет время и сохраняет журнал тест-кейса в Markdown;",
    "saucedemo.spec.js – сами сценарии 1–5. Ожидаемые результаты взяты из прохождения standard_user.",
  ]);
  r.p("Важные настройки (playwright.config.js): тесты идут строго по очереди (workers: 1), потому что корзина пользователя на сайте общая; таймаут действия – 5 секунд, чтобы шаг «сломанного» пользователя быстро падал и попадал в журнал, а не ждал 30 секунд.");
  r.p("Тесты для problem_user и error_user помечены `test.fail()`: Playwright считает такой тест успешным, только если он упал. Это стандартный способ зафиксировать известные дефекты: если однажды они исчезнут, запускатор сообщит об этом. Итог последнего прогона: «5 passed», то есть сценарии 1, 2, 4 прошли, а 3 и 5 упали, как и ожидалось.");

  r.section("2 Сценарий 1: standard_user");
  r.p(`Сценарий: вход, четыре сортировки с добавлением товаров, работа с корзиной и карточками товаров, оформление заказа с данными «test», «autotest», «123», проверка суммы $25.90, завершение заказа и выход. Журнал выполнения – в таблице ${r.nextTab()}.`);
  r.table("Тест-кейс сценария 1 (standard_user)", H, steps("scenario1_standard_user.md"), W, { size: 18 });
  r.p(`${summary("scenario1_standard_user.md")} Все шаги выполнены успешно. В корзине к оформлению остаются Sauce Labs Onesie ($7.99) и Test.allTheThings() T-Shirt ($15.99): 23,98 + налог 1,92 = 25,90 (рисунки ${r.nextFig()}, ${r.nextFig() + 1}).`);
  r.figure(L + "screens/01_standard_total.png", "Страница Checkout: Overview, итог $25.90", 12);
  r.figure(L + "screens/02_standard_complete.png", "Сообщение об успешном заказе", 13);

  r.section("3 Сценарий 2: locked_out_user");
  r.table("Тест-кейс сценария 2 (locked_out_user)", H, steps("scenario2_locked_out_user.md"), W, { size: 18 });
  r.p(`Вход заблокирован, выводится ожидаемое сообщение об ошибке (рисунок ${r.nextFig()}). Сценарий пройден.`);
  r.figure(L + "screens/03_locked_out.png", "Сообщение об ошибке для locked_out_user", 13);

  r.section("4 Сценарий 3: problem_user");
  r.p(`Автотест выполняет те же шаги, что в сценарии 1, а ожидаемые результаты – это результаты standard_user. Тест-кейс-отчёт приведён в таблице ${r.nextTab()}.`);
  r.table("Тест-кейс сценария 3 (problem_user)", H, steps("scenario3_problem_user.md"), W, { size: 18 });
  r.p(`${summary("scenario3_problem_user.md")} Найденные дефекты:`);
  r.numbered([
    "во всех карточках товаров одна и та же картинка (рисунок " + r.nextFig() + ");",
    "сортировка не работает: при любом варианте товары остаются в порядке A to Z, из-за этого «второй» или «третий» товар оказывается другим, чем у standard_user;",
    "кнопка «Add to cart» у части товаров (Bolt T-Shirt, Test.allTheThings() T-Shirt) не срабатывает – в корзину попадают только два товара вместо четырёх;",
    "переход из корзины в описание товара открывает карточку другого товара;",
    "кнопка Remove в карточке товара не работает;",
    "на шаге оформления ввод фамилии попадает в поле имени, поле Last Name остаётся пустым (рисунок " + (r.nextFig() + 1) + "), Continue выдаёт «Error: Last Name is required» – заказ оформить невозможно.",
  ]);
  r.figure(L + "screens/04_problem_inventory.png", "Каталог problem_user: одинаковые картинки у всех товаров", 13);
  r.figure(L + "screens/05_problem_checkout.png", "Форма оформления у problem_user: фамилия попала в поле имени", 13);

  r.section("5 Сценарий 4: performance_glitch_user");
  r.p(`У этого пользователя сайт работает правильно, но с задержками. Чтобы тест не падал по таймауту, таймаут ожидания увеличен до 20 секунд, а в журнале фиксируется, сколько длился каждый шаг (таблица ${r.nextTab()}).`);
  r.table("Тест-кейс сценария 4 (performance_glitch_user)", H, steps("scenario4_performance_glitch_user.md"), W, { size: 18 });
  r.p(`${summary("scenario4_performance_glitch_user.md")} Функциональных ошибок нет, но вход, возврат к списку и сортировка занимают около 5–6 секунд против долей секунды у standard_user – это дефект производительности.`);

  r.section("6 Сценарий 5: error_user");
  r.p(`Сценарий: добавить все товары, проверить корзину, убрать все товары, оформить заказ. Ожидаемое поведение – как у standard_user. Результаты – в таблице ${r.nextTab()}.`);
  r.table("Тест-кейс сценария 5 (error_user)", H, steps("scenario5_error_user.md"), W, { size: 18 });
  r.p(`${summary("scenario5_error_user.md")} Найденные дефекты:`);
  r.numbered([
    "товары Bolt T-Shirt, Fleece Jacket и Test.allTheThings() T-Shirt не добавляются в корзину – добавились только 3 товара из 6 (рисунок " + r.nextFig() + ");",
    "кнопка Remove в каталоге не убирает товар ни у одного из добавленных товаров, корзина остаётся с 3 товарами;",
    "на шаге оформления не заполняется поле Last Name;",
    "сумма заказа $51.81 вместо $0.00, так как товары не удалились;",
    "кнопка Finish не завершает заказ – пользователь остаётся на странице checkout-step-two.",
  ]);
  r.figure(L + "screens/06_error_inventory.png", "Каталог error_user после попытки добавить три товара: Bolt T-Shirt не добавился", 13);

  r.structural("ЗАКЛЮЧЕНИЕ");
  r.p("С помощью Playwright автоматизированы пять сценариев проверки магазина saucedemo.com. Для standard_user сценарий покупки полностью проходит, итоговая сумма $25.90 совпадает с ожидаемой; для locked_out_user выводится правильное сообщение о блокировке.");
  r.p("Для «проблемных» пользователей составлены тест-кейс-отчёты: у problem_user не прошло 17 шагов из 21, у error_user – 16 из 21; у performance_glitch_user найден дефект производительности (задержки 5–6 с). Каждый дефект подтверждается журналом шагов и скриншотами, а запуск всех тестов повторяется одной командой.");

  r.sources([
    "Swag Labs : демонстрационный интернет-магазин Sauce Labs. – URL: https://www.saucedemo.com (дата обращения: 27.10.2026).",
    "Playwright: Installation // Playwright documentation. – URL: https://playwright.dev/docs/intro (дата обращения: 27.10.2026).",
  ]);

  r.appendixStart("Код автотестов");
  r.listing("tests/saucedemo.spec.js", fs.readFileSync(L + "tests/saucedemo.spec.js", "utf8"), { size: 17 });
  r.listing("tests/saucedemo.js", fs.readFileSync(L + "tests/saucedemo.js", "utf8"), { size: 17 });
  r.listing("playwright.config.js", fs.readFileSync(L + "playwright.config.js", "utf8"), { size: 17 });
  await r.save();
})();
