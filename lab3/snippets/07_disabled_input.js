// Disabled Input: нажать кнопку и ввести текст, как только поле станет доступным
// http://uitestingplayground.com/disabledinput

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitFor(condition, timeout = 10000)
{
    const start = Date.now();
    while (!condition())
    {
        if (Date.now() - start > timeout) throw new Error("Не дождались за " + timeout + " мс");
        await delay(50);
    }
}

async function main()
{
    const input = document.querySelector("#inputField");
    document.querySelector("#enableButton").click();
    console.log("Поле заблокировано:", input.disabled);

    const start = Date.now();
    await waitFor(() => !input.disabled);
    console.log("Поле стало доступно через", Date.now() - start, "мс");

    input.value = "Autotest";
    input.dispatchEvent(new Event("change", { bubbles: true }));   // страница слушает onchange
    console.log(document.querySelector("#opstatus").textContent);
}

main();
