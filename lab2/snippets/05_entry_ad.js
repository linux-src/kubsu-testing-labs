// Entry Ad: закрыть модальное окно с рекламой
// http://the-internet.herokuapp.com/entry_ad

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ждём, пока условие станет истинным (или выйдет время)
async function waitFor(condition, timeout = 10000)
{
    const start = Date.now();
    while (!condition())
    {
        if (Date.now() - start > timeout) throw new Error("Не дождались за " + timeout + " мс");
        await delay(100);
    }
}

async function main()
{
    const modal = document.querySelector("#modal");
    // окно показывается через 0.5 с после загрузки страницы
    await waitFor(() => modal.style.display !== "none");
    document.querySelector("#modal .modal-footer p").click();
    await waitFor(() => modal.style.display === "none");
    console.log("Модальное окно закрыто");
}

main();
