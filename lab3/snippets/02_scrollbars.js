// Scrollbars: прокрутить область так, чтобы кнопка стала видна, и нажать на неё
// http://uitestingplayground.com/scrollbars

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

// видна ли кнопка внутри прокручиваемого контейнера
function isVisibleIn(element, container)
{
    const e = element.getBoundingClientRect();
    const c = container.getBoundingClientRect();
    return e.top >= c.top && e.bottom <= c.bottom && e.left >= c.left && e.right <= c.right;
}

async function main()
{
    const button = document.querySelector("#hidingButton");
    const scrollView = button.closest("div[style*='overflow']");

    console.log("До прокрутки видна:", isVisibleIn(button, scrollView));
    button.scrollIntoView({ block: "center", inline: "center" });
    await delay(300);
    console.log("После прокрутки видна:", isVisibleIn(button, scrollView));

    let clicked = false;
    button.addEventListener("click", () => clicked = true, { once: true });
    button.click();
    console.log(clicked ? "PASS: по кнопке кликнули" : "FAIL: клика не было");
}

main();
