// Large & Deep DOM: поменять текст у элемента с номером подгруппы в списке и в таблице
// http://the-internet.herokuapp.com/large

const SUBGROUP = "41.2";      // номер своей подгруппы (группа ФИ 41/2)
const NEW_TEXT = "Баландин";

// в списке у элемента id вида sibling-41.2; точка в id мешает CSS (#sibling-41.2 — это id + класс),
// поэтому ищем через getElementById
const item = document.getElementById("sibling-" + SUBGROUP);
// внутри элемента есть вложенные div — меняем только его собственный текстовый узел
item.firstChild.textContent = NEW_TEXT;

// в таблице номер «строка.столбец» записан прямо в тексте ячейки
const [row, col] = SUBGROUP.split(".");
const cell = document.querySelector(`#large-table tbody tr:nth-child(${row}) td.column-${col}`);
console.log("Ячейка до:", cell.textContent);
cell.textContent = NEW_TEXT;

console.log("Список:", item.firstChild.textContent.trim(), "Таблица:", cell.textContent);
