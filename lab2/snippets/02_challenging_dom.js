// Challenging DOM: нажать на ссылку delete в 7-й строке таблицы
// http://the-internet.herokuapp.com/challenging_dom

function getElementByXPath(path)
{
    return document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
}

// id и классы кнопок на этой странице генерируются случайно,
// поэтому ищем не по ним, а по структуре таблицы и тексту ссылки
const link = getElementByXPath("//table/tbody/tr[7]//a[text()='delete']");
console.log("Строка 7:", link.closest("tr").cells[0].textContent);
link.click();
console.log("Адрес после клика:", location.href);
