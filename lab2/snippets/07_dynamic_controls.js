// Dynamic Controls: два сценария выполняются асинхронно одновременно
// http://the-internet.herokuapp.com/dynamic_controls

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitFor(condition, timeout = 15000)
{
    const start = Date.now();
    while (!condition())
    {
        if (Date.now() - start > timeout) throw new Error("Не дождались за " + timeout + " мс");
        await delay(100);
    }
}

// 1) флажок -> 2 с -> Remove -> ждём -> Add -> ждём -> флажок
async function checkboxScenario()
{
    const button = document.querySelector("#checkbox-example button");

    document.querySelector("#checkbox-example input[type='checkbox']").click();
    await delay(2000);

    button.click();                                           // Remove
    await waitFor(() => button.textContent === "Add" && !button.disabled);
    console.log("[1]", document.querySelector("#message").textContent);

    button.click();                                           // Add
    await waitFor(() => button.textContent === "Remove" && !button.disabled);
    console.log("[1]", document.querySelector("#checkbox-example #message").textContent);

    // флажок создан заново, поэтому ищем его ещё раз
    const checkbox = document.querySelector("#checkbox-example input[type='checkbox']");
    checkbox.click();
    console.log("[1] флажок стоит:", checkbox.checked);
}

// 2) Enable -> ждём -> пишем текст -> Disable
async function inputScenario()
{
    const button = document.querySelector("#input-example button");
    const input = document.querySelector("#input-example input");

    button.click();                                           // Enable
    await waitFor(() => !input.disabled && !button.disabled);
    console.log("[2] поле включено");

    input.value = "Привет из автотеста";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    button.click();                                           // Disable
    await waitFor(() => input.disabled && button.textContent === "Enable" && !button.disabled);
    console.log("[2] поле выключено, в нём:", input.value);
}

async function main()
{
    // Promise.all запускает обе функции сразу и ждёт, пока закончатся обе
    await Promise.all([checkboxScenario(), inputScenario()]);
    console.log("Оба сценария выполнены");
}

main();
