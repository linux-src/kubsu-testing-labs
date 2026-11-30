// Progress Bar: нажать Start, дождаться 75% и нажать Stop как можно точнее
// http://uitestingplayground.com/progressbar

const bar = document.querySelector("#progressBar");

// MutationObserver вызывает функцию сразу при изменении атрибута полоски,
// а не раз в N мс, как опрос через setInterval, — так остановка получается точнее
const observer = new MutationObserver(() =>
{
    const value = Number(bar.getAttribute("aria-valuenow"));
    if (value >= 75)
    {
        document.querySelector("#stopButton").click();
        observer.disconnect();
        console.log("Остановлено на", value + "%.", document.querySelector("#result").textContent);
    }
});
observer.observe(bar, { attributes: true, attributeFilter: ["aria-valuenow"] });

document.querySelector("#startButton").click();
