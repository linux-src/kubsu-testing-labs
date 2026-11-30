// Hovers: показать описания без наведения мыши, через 10 с открыть профиль второго пользователя
// http://the-internet.herokuapp.com/hovers

function getElementByXPath(path)
{
    return document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
}

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main()
{
    // подписи скрыты CSS-правилом .figcaption {display: none} и появляются по :hover,
    // поэтому просто включаем их отображение напрямую
    document.querySelectorAll(".figure .figcaption").forEach(c => c.style.display = "block");
    await delay(10000);
    getElementByXPath("(//div[@class='figure'])[2]//a[text()='View profile']").click();
}

main();
