// Animated Button: запустить анимацию, дождаться окончания и нажать Moving Target
// http://uitestingplayground.com/animation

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
        await delay(100);
    }
}

async function main()
{
    const target = document.querySelector("#movingTarget");
    document.querySelector("#animationButton").click();

    // пока кнопка крутится, у неё есть класс spin; ждём, когда он пропадёт
    await waitFor(() => target.classList.contains("spin"));
    await waitFor(() => !target.classList.contains("spin"));

    target.click();
    const status = document.querySelector("#opstatus").textContent;
    console.log(status);
    console.log(status.includes("spin") ? "FAIL: кликнули во время анимации" : "PASS: класс без spin");
}

main();
