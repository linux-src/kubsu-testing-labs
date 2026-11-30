// Шпаргалка к сдаче лаб по тестированию: компактно, без ГОСТа.
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, LevelFormat, Footer, PageNumber, LineRuleType,
} = require("docx");

const C = []; // содержимое
const runs = (text) => {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun(text.slice(last, m.index)));
    const t = m[0];
    out.push(t.startsWith("**") ? new TextRun({ text: t.slice(2, -2), bold: true })
      : new TextRun({ text: t.slice(1, -1), font: "Consolas", size: 19, color: "1F4E79" }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun(text.slice(last)));
  return out;
};
const h1 = (t) => C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], spacing: { before: 280 }, border: { bottom: { style: "single", size: 6, color: "1F4E79", space: 2 } }, keepNext: true }));
const h2 = (t) => C.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] }));
const p = (t) => C.push(new Paragraph({ children: runs(t), spacing: { after: 80 } }));
const ul = (items) => items.forEach((t) => C.push(new Paragraph({ numbering: { reference: "b", level: 0 }, children: runs(t) })));
const qa = (pairs) => pairs.forEach(([q, a]) => {
  C.push(new Paragraph({ children: [new TextRun({ text: "В: " + q, bold: true, color: "7B2C00" })], spacing: { before: 100 }, keepNext: true }));
  C.push(new Paragraph({ children: runs("О: " + a), spacing: { after: 60 } }));
});
const code = (text) => text.split("\n").forEach((l, i, arr) => C.push(new Paragraph({
  children: [new TextRun({ text: l || " ", font: "Consolas", size: 18 })],
  shading: { type: "clear", fill: "F2F2F2" }, spacing: { after: i === arr.length - 1 ? 100 : 0, line: 240 }, keepLines: true,
})));

module.exports = { h1, h2, p, ul, qa, code, C };

// ======================================================================== содержание
C.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Шпаргалка к сдаче лабораторных", bold: true, size: 36 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Тестирование и отладка ПО · Э. Р. Городецкий · ФИ 41/2 · вариант 1", size: 22, color: "555555" })], spacing: { after: 200 } }));
p("Как пользоваться: по каждой лабе – «что сделано в двух фразах», «как это работает», цифры из отчёта и вопросы, которые вероятно зададут. Все цифры – из реальных запусков (27.10.2026). Код лежит в `~/Projects/KubSU/testing/labN`, отчёты – в `testing/reports`.");
h2("Общие понятия (могут спросить на любой лабе)");
qa([
  ["Что такое автотест?", "Программа, которая выполняет действия пользователя (или вызывает код) и **сама проверяет результат** – сравнивает фактическое с ожидаемым и говорит PASS/FAIL. Без проверки это не тест, а скрипт."],
  ["Тест-кейс – из чего состоит?", "Номер/название, предусловия, шаги, **ожидаемый результат**, **фактический результат**, статус (пройден/не пройден). В ЛР 4 журнал шагов – это и есть тест-кейсы."],
  ["Явное и неявное ожидание? Почему не sleep?", "Фиксированная пауза (sleep) либо слишком длинная (тест медленный), либо слишком короткая (тест «мигает»). **Явное ожидание** ждёт конкретного условия с таймаутом: `waitFor(() => !input.disabled)` в ЛР 2–3, авто-ожидание в Playwright в ЛР 4."],
  ["Что такое flaky (нестабильный) тест?", "Тест, который то проходит, то падает без изменений в коде – обычно из-за гонок и фиксированных пауз. Лечится ожиданиями условий и независимостью тестов (поэтому в ЛР 4 Reset App State и workers: 1)."],
  ["Виды тестирования по уровню", "Модульное (unit, ЛР 10), интеграционное, системное (end-to-end через UI – ЛР 2–6), приёмочное. По цели: функциональное, нагрузочное (ЛР 7), регрессионное (CI в ЛР 10)."],
  ["Регрессия", "Ошибка в том, что раньше работало, после нового изменения. Ловится автотестами при каждом коммите (ЛР 10: коммит с a + b вместо a * b)."],
]);

// ---------------------------------------------------------------- ЛР 1
h1("ЛР 1. Селекторы XPath и CSS");
p("**Сделано:** пройдены все уровни XPath Diner (21) и CSS Diner (32); ответы в `lab1/answers.py`, скрипт `check_games.py` (Playwright) сам вводит их в тренажёры – результат 21/21 и 32/32.");
h2("Шпаргалка по синтаксису");
code(`XPath                                   CSS
//plate              все plate           plate
//plate/apple        прямой ребёнок      plate > apple
//plate//apple       потомок             plate apple
//*[@id='fancy']     по id               #fancy
//*[contains(@class,'small')]  класс     .small
//*[@for]            есть атрибут        [for]
//*[@for='Vitaly']   равен               [for='Vitaly']
starts-with(@for,'Sa')   начинается      [for^='Sa']
(нет ends-with в 1.0)    кончается       [for$='ato']
contains(@for,'obb')     содержит        [for*='obb']
following-sibling::apple  соседи после   plate ~ apple / plate + apple
preceding-sibling::apple  соседи до      (нет)
parent::plate / ..        родитель       (нет, только :has())
(//pickle)[3]        3-й в документе     (нет)
//plate/*[last()]    последний ребёнок   plate :last-child
//a[text()='delete'] по тексту           (нет)
//plate | //bento    объединение         plate, bento`);
h2("Вопросы");
qa([
  ["Что такое селектор?", "Шаблон, по которому из дерева DOM выбираются элементы. CSS-селекторы – для стилей и поиска, XPath – язык путей в XML/HTML-дереве."],
  ["Комбинатор в XPath?", "Шаги пути: `/` – ребёнок, `//` – потомок на любой глубине, `|` – объединение. Плюс оси: `parent::`, `ancestor::`, `following-sibling::`, `preceding-sibling::`."],
  ["Атрибуты в XPath?", "Через `@` в предикате: `//*[@for]`, `[@for='x']`, функции `contains`, `starts-with`. Окончание – через `substring(@for, string-length(@for) - 2) = 'ato'` (уровень 19), т.к. ends-with есть только в XPath 2.0."],
  ["Наследник в XPath?", "`//plate//apple` или `descendant::apple`. Прямой ребёнок – `/`."],
  ["Соседи в XPath?", "`following-sibling::` (после), `preceding-sibling::` (до). «Ровно следующий» – `following-sibling::*[1]`."],
  ["Выбор по id в CSS?", "`#fancy`. Если в id точка – экранировать `#sibling-41\\.2` или `getElementById` (ЛР 2, Large DOM)."],
  ["Комбинатор в CSS?", "пробел – потомок, `>` – ребёнок, `+` – соседний следующий, `~` – любой следующий сосед, `,` – группа."],
  ["Соседи в CSS?", "`A + B` – B сразу после A; `A ~ B` – все B после A на том же уровне. Предыдущего соседа CSS не выбирает."],
  ["Атрибуты в CSS?", "`[a]`, `[a='v']`, `[a^='v']` начало, `[a$='v']` конец, `[a*='v']` подстрока, `[a~='v']` слово в списке."],
  ["XPath или CSS – что лучше?", "CSS короче и быстрее; XPath умеет ходить вверх по дереву, к предыдущим соседям и искать по тексту. Индексация: в XPath с 1, в `:nth-child` тоже с 1, а в JS-массивах с 0."],
  ["Как проверить селектор в браузере?", "Консоль: `$x(\"//plate\")`, `$$(\"plate\")`, `document.querySelectorAll(...)`; в Elements – Ctrl+F и вставить селектор."],
]);

// ---------------------------------------------------------------- ЛР 2
h1("ЛР 2. Автотесты на JS в консоли (the-internet.herokuapp.com)");
p("**Сделано:** 11 сниппетов в `lab2/snippets/`, проверены скриптом `check_snippets.py` (вставляет сниппет в страницу и проверяет результат) – **11/11**. Подгруппа в Large DOM – **41.2**.");
h2("Приёмы, которые надо уметь объяснить");
code(`// XPath из кода (а не из консоли) — через document.evaluate
function getElementByXPath(path) {
  return document.evaluate(path, document, null,
    XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
}
// пауза
const delay = ms => new Promise(r => setTimeout(r, ms));
// ожидание условия с таймаутом
async function waitFor(cond, timeout = 10000) {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeout) throw new Error("timeout");
    await delay(100);
  }
}
// после программной смены value — вызвать событие
select.value = "2";
select.dispatchEvent(new Event("change", { bubbles: true }));
// два сценария одновременно
await Promise.all([checkboxScenario(), inputScenario()]);`);
h2("Кратко по заданиям");
ul([
  "**Add/Remove** – 4 клика по `//button[@onclick='addElement()']`, через 3 с клик по `(//button[@class='added-manually'])[3]` → осталось 3 кнопки.",
  "**Challenging DOM** – id/классы кнопок случайные → ищем `//table/tbody/tr[7]//a[text()='delete']`; проверка – в адресе `#delete`.",
  "**Checkboxes** – `click()`, а не `checked = true`, чтобы сработали события; проверка состояния перед кликом.",
  "**Dropdown** – `value` + событие change; через 5 с Option 2.",
  "**Entry Ad** – окно появляется с задержкой → waitFor, клик «Close», waitFor скрытия.",
  "**Login** – tomsmith / SuperSecretPassword! → /secure, «You logged into a secure area!».",
  "**Dynamic Controls** – две async-функции через `Promise.all`; в логе сообщения [1] и [2] перемешаны = шли параллельно. После Add флажок создан заново – искать снова.",
  "**Slider** – value 0, +0.5 каждую секунду до 5, событие change (страница слушает onchange).",
  "**Hovers** – подписи `display: none` до :hover → ставим `style.display = 'block'`; через 10 с «View profile» второго → /users/2 (на сайте там «Not Found» – это нормально, проверяем адрес).",
  "**Sortable Tables** – клик по заголовку (tablesorter), заголовок ищем по тексту; «зарплата» = столбец Due.",
  "**Large & Deep DOM** – `getElementById('sibling-41.2')` (в CSS точка = класс!), в таблице строка 41, столбец 2 → текст «Баландин».",
]);
h2("Вопросы");
qa([
  ["document.querySelector?", "Стандартный метод DOM: CSS-селектор → **первый** элемент или null. `querySelectorAll` → статический NodeList всех. Можно вызывать у элемента – поиск внутри него. Работает везде."],
  ["$x?", "Функция **только консоли DevTools** (Command Line API): XPath → **массив** узлов, даже если один (`$x(...)[0].click()`). В сниппетах/коде сайта её нет."],
  ["document.evaluate?", "Стандартный способ выполнить XPath из JS: `evaluate(xpath, контекст, nsResolver, тип, result)`. `FIRST_ORDERED_NODE_TYPE` → `.singleNodeValue`; `ORDERED_NODE_SNAPSHOT_TYPE` → `snapshotLength`, `snapshotItem(i)`."],
  ["Что такое сниппет?", "Сохранённый скрипт в DevTools → Sources → Snippets, запускается Ctrl+Enter в контексте открытой страницы."],
  ["Почему dispatchEvent?", "Присваивание value из кода **не генерирует** события input/change, а страница обновляется именно по ним."],
  ["Promise.all vs await по очереди?", "await по очереди – второй сценарий начнётся после первого; Promise.all запускает оба сразу и ждёт оба."],
]);

// ---------------------------------------------------------------- ЛР 3
h1("ЛР 3. UI Testing Playground");
p("**Сделано:** 7 сниппетов (`lab3/snippets/`), проверка – **7/7**.");
ul([
  "**Text Input** – ввести имя кнопки: нужны события input **и** change, иначе имя не меняется. → кнопка «Autotest».",
  "**Scrollbars** – кнопка спрятана в прокручиваемом div: `scrollIntoView()`, видимость через `getBoundingClientRect` (до – false, после – true), клик.",
  "**Dynamic Table** – столбцы/строки перемешиваются при загрузке → индекс CPU ищем **по заголовку**, строку – по имени Chrome; таблица на div с ARIA-ролями (`[role='cell']`). Значение совпало с жёлтой подписью (2.4% = 2.4%).",
  "**Progress Bar** – `MutationObserver` на атрибут aria-valuenow: реагирует сразу на изменение → Stop ровно на 75% (**Result: 0**).",
  "**Visibility** – после Hide проверяем каждую кнопку: удалена из DOM, нулевой размер, перекрыта (#hidingLayer, через `elementFromPoint`), opacity 0, visibility hidden, display none, за экраном.",
  "**Animated Button** – ждём появления и исчезновения класса `spin`, потом клик → «class name is 'btn btn-primary'» (без spin).",
  "**Disabled Input** – Enable, ждём `!input.disabled` (≈5 с), ввод + change → «Value changed to: Autotest».",
]);
qa([
  ["Чем MutationObserver лучше опроса setInterval?", "Вызывается сразу при изменении DOM, а не раз в N мс – нет задержки и лишней нагрузки. Поэтому остановка ровно на 75%."],
  ["Элемент есть в DOM – значит виден?", "Нет: display:none, visibility:hidden, opacity:0, нулевой размер, за экраном, перекрыт другим элементом. Selenium/Playwright такие элементы не кликают."],
  ["Почему не искать столбец по номеру?", "В Dynamic Table порядок меняется при каждой загрузке – тест стал бы случайным. Ищем по смыслу (тексту заголовка)."],
]);

// ---------------------------------------------------------------- ЛР 4
h1("ЛР 4. Playwright: saucedemo.com");
p("**Сделано:** `lab4/tests/saucedemo.spec.js` (сценарии) + `saucedemo.js` (класс действий SauceDemo и журнал StepLog). Запуск `npx playwright test` → **5 passed** (3 и 5 помечены `test.fail()` и обязаны упасть). Журналы тест-кейсов – `lab4/reports/*.md`.");
h2("Цифры");
ul([
  "Сценарий 1 (standard_user): 21 шаг, 0 ошибок; в корзине Onesie $7.99 + Red T-Shirt $15.99 = 23.98 + налог 1.92 = **$25.90**.",
  "Сценарий 2 (locked_out_user): «Epic sadface: Sorry, this user has been locked out.»",
  "Сценарий 3 (problem_user): **17 из 21** шагов упали.",
  "Сценарий 4 (performance_glitch_user): ошибок нет, но вход ~6 с, возврат к списку ~5 с, сортировка ~5 с.",
  "Сценарий 5 (error_user): **16 из 21** упали, итог $51.81 вместо $0.",
]);
h2("Дефекты");
ul([
  "**problem_user:** у всех товаров одна картинка (собака); сортировка не работает (всегда A–Z); Add to cart не работает у Bolt T-Shirt и Red T-Shirt; из корзины открывается карточка другого товара; Remove в карточке не работает; фамилия вводится в поле имени → «Last Name is required», заказ не оформить.",
  "**error_user:** не добавляются Bolt T-Shirt, Fleece Jacket, Red T-Shirt (3 из 6); Remove не работает ни у одного; не заполняется Last Name; Finish не завершает заказ.",
  "**performance_glitch_user:** дефект производительности (задержки 5–6 с).",
]);
qa([
  ["Что такое Playwright?", "Фреймворк Microsoft для e2e-тестов браузера: сам запускает Chromium/Firefox/WebKit, **автоматически ждёт** элементы перед действием, делает скриншоты/трейсы, есть test runner `@playwright/test` и HTML-отчёт."],
  ["Зачем test.fail()?", "Помечает тест «ожидаемо падающим» (известный дефект). Если он упал – это успех; если вдруг прошёл – runner сообщит, что дефект исчез."],
  ["Почему workers: 1?", "Корзина пользователя хранится на стороне сайта общая – параллельные тесты мешали бы друг другу. Плюс Reset App State после каждого сценария."],
  ["Почему actionTimeout 5 с?", "У сломанного пользователя элемента может не быть – шаг быстро падает и попадает в журнал, а не висит 30 с. Для performance_glitch_user таймаут увеличен до 20 с."],
  ["Как находите элементы?", "По атрибутам `data-test` (специально для тестов, не меняются при редизайне), например `[data-test=add-to-cart]`."],
  ["Что такое Page Object?", "Класс, который прячет селекторы и действия страницы за методами (`login`, `sort`, `openCart`). Мой SauceDemo – это он. Если сайт поменяется – правим в одном месте."],
]);

// ---------------------------------------------------------------- ЛР 5
h1("ЛР 5. Автотесты десктопных приложений (pyautogui)");
p("**Сделано:** выбран **pyautogui** (кроссплатформенный, у меня Linux Mint; AutoIt/AHK – только Windows). Три примера в `lab5/`, запуск на виртуальном экране: `./run_in_xvfb.sh 02_xed_autotest.py`.");
ul([
  "`01_basics.py` – размер экрана 1280×800, `moveTo`/`moveRel` (assert позиции), функции клавиатуры, скриншот.",
  "`02_xed_autotest.py` – открыть файл в xed, напечатать 2 строки, Ctrl+S; проверка **по файлу на диске** → PASS.",
  "`03_calculator_autotest.py` – xcalc: 3 выражения с клавиатуры, 1 мышью (кнопки ищутся **по картинке** `locateCenterOnScreen`); результат читается кликом по дисплею → выделение X11 → `xclip` → **4/4** (12*34=408, 2^10=1024, 7-10=-3, 100÷8=12,5).",
]);
qa([
  ["Главный минус pyautogui?", "Не видит элементы окна – только координаты и пиксели; нет обратной связи (кроме скриншотов) и контроля фокуса. Компенсировал: xdotool (активировать окно), xclip/файл (получить результат)."],
  ["Чем pywinauto/AutoIt лучше?", "Работают с элементами окна по классам/свойствам (UIA, Win32): нажимают кнопку «по указателю», читают текст поля – тест не зависит от координат. Но Windows."],
  ["Зачем Xvfb?", "Виртуальный X-сервер в памяти: тест двигает «свою» мышь, не мешает работать и не сбивается от касания мыши. metacity нужен, чтобы окна получали фокус."],
  ["FAILSAFE?", "`pyautogui.FAILSAFE = True` – увести мышь в левый верхний угол = аварийная остановка скрипта. `PAUSE` – пауза после каждого действия."],
  ["Почему не gnome-calculator?", "GTK4 без видеоускорения в Xvfb рисует чёрное окно – взял xcalc (X11)."],
  ["Какие проблемы поиска по картинке были?", "Кнопка под курсором подсвечивается и не совпадает с шаблоном – увожу мышь после клика; шаблон «8» сначала вырезал с кнопки «B» – тест поймал неверный результат. Без OpenCV только точное совпадение (нет `confidence`)."],
  ["Почему 12,5 через запятую?", "Русская локаль системы."],
]);

// ---------------------------------------------------------------- ЛР 6
const lab6 = fs.existsSync(__dirname + "/cheat_lab6.js");
if (lab6) require("./cheat_lab6.js");
else {
  h1("ЛР 6. Автотесты C#-приложений");
  p("**Не выполнена** – см. отчёт о статусе.");
}

// ---------------------------------------------------------------- ЛР 7
if (fs.existsSync(__dirname + "/cheat_lab7.js")) require("./cheat_lab7.js");
else {
  h1("ЛР 7. Нагрузочное тестирование JMeter");
  p("**Не выполнена** – см. отчёт о статусе.");
}

// ---------------------------------------------------------------- ЛР 8
h1("ЛР 8. Сети Петри (вариант 1)");
p("**Сделано:** скрипт `lab8/petri.py` строит матрицы D⁻, D⁺, D, дерево достижимости (Карп – Миллер с ω), проверяет ограниченность, безопасность, живость; рисует сети и деревья; сохраняет PNML для PIPE (`lab8/out/*.xml`).");
h2("Теория в 6 строк");
ul([
  "Сеть N = (P, T, I, O): позиции (кружки), переходы (планки), дуги с весами. Разметка M – фишки по позициям.",
  "Переход **разрешён**, если во всех входных позициях фишек ≥ веса дуги. Срабатывание: забрать из входных, положить в выходные.",
  "**D⁻** (входная): строка t, столбец p – вес дуги p→t. **D⁺** (выходная): вес t→p. **D = D⁺ − D⁻**, `M' = M + e[t]·D`.",
  "**Дерево достижимости**: от M0 перебираем разрешённые переходы; **дублирующая** вершина – разметка уже была; **терминальная** – ничего не разрешено (тупик); если новая разметка ≥ предка и где-то > – ставим **ω** (неограниченно).",
  "**Ограниченная** – нет ω (≤ k фишек); **безопасная** – k = 1; **живая** – из любой достижимой разметки можно запустить любой переход (тупик ⇒ не живая).",
  "Петля (позиция и вход, и выход перехода) в D даёт 0 – её видно только в D⁻ и D⁺.",
]);
h2("Задание 1 (рисунок 1)");
p("Безымянный нижний переход назвал **t4**. M0 = (1, 0, 0). t1: P1→P1 + 2·P3; t2: P2+P3→P1; t3: P2+2·P3→P2; t4: P1+P3→P2+P3.");
code(`D:      P1  P2  P3        Дерево:
  t1    0   0   2       (1,0,0) -t1-> (1,0,ω)   ← ω: t1 «накачивает» P3
  t2    1  -1  -1          (1,0,ω) -t1-> дубль;  -t4-> (0,1,ω)
  t3    0   0  -2          (0,1,ω) -t2-> (1,0,ω) дубль; -t3-> (0,1,ω) дубль
  t4   -1   1   0`);
p("**Вывод:** P3 ≤ ω → сеть **не ограничена, не безопасна**; тупиков нет.");
h2("Задание 2 (рисунок 1)");
p("P1 – верх с фишкой; P2, P3 – левый блок; P4, P5, P6, P7 – правый. t1, t2 – из P1 влево; t3 – под P2 (возвращает в P2 **и** в P1); t4 = P2+P3; t5 под t4; t6 – развилка вправо; t7, t8; t9 – слияние в P1.");
ul([
  "**Ошибка 1:** дуга **t4 → t5** – переход в переход, так нельзя → добавил позицию **P8**.",
  "**Ошибка 2 (не безопасна, не ограничена):** t3 берёт 1 фишку из P2 и кладёт в P2 и P1 – фишки «размножаются»: t1, t3 → (1,1,…) → ω.",
  "**Ошибка 3 (не живая):** t1 и t2 конкурируют за одну фишку P1. После t2 → (0,0,1,0,0,0,0,0): P3 ждёт пару в P2 для t4 – **тупик**.",
  "**Исправление:** P8 между t4 и t5; у t3 убрана дуга в P1 (петля P2→t3→P2); t1 – развилка P1 → P2 и P3, t2 удалён.",
  "Результат: дерево 11 вершин, **7 разметок**, все границы 1 → **безопасна**, тупиков нет, все переходы достижимы из любой разметки → **живая**.",
]);
h2("Задание 3: P = 5, T = 7, глубина ≤ 7");
code(`t1: P1 → P2, P3   (развилка)      t5: P1 → P4, P5  (быстрый запуск)
t2: P2 → P4                         t6: P4 → P2      (доработка)
t3: P3 → P5                         t7: P5 → P3      (доработка)
t4: P4 + P5 → P1  (синхронизация)
Инварианты: P1+P2+P4 = 1,  P1+P3+P5 = 1  ⇒ ≤ 1 фишки везде ⇒ безопасна`);
p("Достижимо 5 разметок: (1,0,0,0,0) и (P2|P4)×(P3|P5). Дерево кончилось на глубине 3 (дальше дубли). Живая, тупиков нет.");
qa([
  ["Чем дерево достижимости отличается от графа?", "В дереве повторяющиеся разметки – отдельные (дублирующие) листья; в графе каждая разметка – одна вершина, и есть циклы. Живость я проверял по графу."],
  ["Почему ω и что это?", "Если из разметки M можно попасть в M' ≥ M (и где-то больше), цикл можно крутить бесконечно – фишек в той позиции сколько угодно. ω делает дерево конечным."],
  ["Как доказать безопасность без перебора?", "Инвариант позиций: вектор y, для которого D·y = 0. Тогда сумма y·M постоянна. В задании 3 это P1+P2+P4 и P1+P3+P5, обе = 1."],
  ["PIPE?", "Platform Independent Petri net Editor – рисование, симуляция, анализ (Reachability graph, State space analysis: bounded, safe, deadlock). Мои сети – в PNML (`out/*.xml`), открываются в PIPE через File → Open."],
]);

// ---------------------------------------------------------------- ЛР 9
h1("ЛР 9. Grafana + PostgreSQL");
p("**Сделано:** `lab9/docker-compose.yaml` – Grafana 12.2.0 (порт 3000, admin/admin) + PostgreSQL 16 с базой StudentsDB (TestDB.sql из ЛР 6, пароль 123). Источник данных и дашборд из 6 панелей созданы скриптом `setup_grafana.py` через HTTP API (то же, что мышкой).");
code(`cd ~/Projects/KubSU/testing/lab9
docker compose up -d          # поднять (down — остановить)
xdg-open http://127.0.0.1:3000   # дашборд «ЛР 9 — StudentsDB»`);
ul([
  "Host в источнике: `postgres:5432` – имя сервиса в той же compose-сети (вместо host.docker.internal из задания).",
  "Из TestDB.sql убрал `LOCALE = 'Russian_Russia.1251'` – в Linux-контейнере такой локали нет.",
  "Панели: группы по специальностям (ФИИТ 8, ПМИ 3, ПИ 2), наборы по годам, размер базы (7,69 МиБ), записей в таблицах (4/7/13), активность из `pg_stat_database` (подключения, commit, rollback, строки), содержимое view v1.",
  "Запросы – в режиме **Code** (а не Builder), формат Table.",
]);
qa([
  ["Что такое Grafana?", "Платформа визуализации метрик: подключается к источникам (Postgres, Prometheus…), выполняет запросы, рисует панели на дашбордах, умеет алерты."],
  ["Что такое pg_stat_database?", "Системное представление PostgreSQL со статистикой по базе: numbackends (подключения), xact_commit/rollback, tup_returned/inserted/updated/deleted."],
  ["Как Grafana видит Postgres в Docker?", "Оба в одной сети compose – по имени сервиса. Если бы Postgres был на хосте – host.docker.internal; в отдельном контейнере без общей сети – по IP контейнера."],
  ["Зачем это тестировщику?", "Наблюдать систему во время нагрузочного теста/автотестов: рост транзакций, ошибки (rollback), размер базы, время ответа."],
]);

// ---------------------------------------------------------------- ЛР 10
h1("ЛР 10. GitHub Actions");
p("**Сделано:** репозиторий **github.com/linux-src/kubsu-testing-lab10** (публичный): FastAPI-приложение `main.py`, 10 тестов `tests.py` (unittest + TestClient), workflow `.github/workflows/test_on_push.yaml`.");
code(`on: push (любая ветка) и pull_request
runs-on: ubuntu-latest
steps: checkout@v4 → setup-python@v5 (3.12) → pip install -r requirements.txt coverage
       → coverage run -m unittest -v tests.py → coverage report -m`);
ul([
  "Запуск 1 «Add FastAPI app…» – ✅ (9 тестов).",
  "Запуск 2 «Add multiply endpoint» – ❌: специально `a + b` вместо `a * b`, test_multiply: `{'result': 9.0} != {'result': 20}`.",
  "Запуск 3 «Fix multiply endpoint» – ✅ 10 тестов, покрытие main.py 100 %. Каждый запуск 16–24 с.",
  "Исправления примера: requirements.txt был в UTF-16 (pip бы упал) → UTF-8; версии actions обновлены; добавлены типы параметров (422 при ошибке).",
]);
qa([
  ["Что такое CI?", "Непрерывная интеграция: каждое изменение автоматически собирается и тестируется на чистой машине; ошибка видна сразу у коммита."],
  ["Workflow, job, step, runner?", "Workflow – YAML-сценарий; job – набор шагов на одной машине; step – команда (`run`) или готовое действие (`uses`); runner – виртуальная машина GitHub (ubuntu-latest)."],
  ["Как Actions понимает, что тесты упали?", "Команда завершилась с ненулевым кодом возврата → шаг и весь запуск красные, следующие шаги пропускаются."],
  ["TestClient?", "Клиент FastAPI/Starlette (на httpx), вызывает приложение напрямую без uvicorn и сети – быстро и стабильно."],
  ["Что такое coverage?", "Доля строк кода, выполненных тестами. `coverage run` собирает, `coverage report -m` показывает процент и непокрытые строки."],
]);

// ======================================================================== сборка
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 21 }, paragraph: { spacing: { line: 264, lineRule: LineRuleType.AUTO } } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 30, bold: true, color: "1F4E79" }, paragraph: { spacing: { after: 120 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, color: "2E75B6" }, paragraph: { spacing: { before: 160, after: 80 }, outlineLevel: 1, keepNext: true } },
    ],
  },
  numbering: { config: [{ reference: "b", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { left: 850, right: 850, top: 850, bottom: 850 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
    children: C,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync("../Шпаргалка_тестирование.docx", b); console.log("saved"); });
