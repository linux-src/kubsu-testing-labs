// Dynamic Table: найти загрузку CPU у процесса Chrome и сравнить с жёлтой подписью
// http://uitestingplayground.com/dynamictable

// столбцы и строки при каждой загрузке меняются местами,
// поэтому номер столбца ищем по заголовку, а строку — по имени процесса
const headers = [...document.querySelectorAll("[role='columnheader']")].map(h => h.textContent);
const cpuIndex = headers.indexOf("CPU");

const rows = [...document.querySelectorAll("[role='rowgroup'] [role='row']")];
const chromeRow = rows.find(r => r.querySelector("[role='cell']")?.textContent === "Chrome");
const cpuFromTable = chromeRow.querySelectorAll("[role='cell']")[cpuIndex].textContent;

const label = document.querySelector("p.bg-warning").textContent;   // "Chrome CPU: 8.6%"
const cpuFromLabel = label.split(":")[1].trim();

console.log("В таблице:", cpuFromTable, "| в подписи:", cpuFromLabel);
console.log(cpuFromTable === cpuFromLabel ? "PASS: значения совпадают" : "FAIL: значения разные");
