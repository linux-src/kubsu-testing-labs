// Horizontal Slider: поставить 0, затем каждую секунду прибавлять 0.5, пока не дойдём до 5
// http://the-internet.herokuapp.com/horizontal_slider

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

function setSlider(slider, value)
{
    slider.value = value;
    // на странице подпись обновляется по событию change (onchange="showValue(...)")
    slider.dispatchEvent(new Event("change", { bubbles: true }));
    console.log("Слайдер:", document.querySelector("#range").textContent);
}

async function main()
{
    const slider = document.querySelector(".sliderContainer input[type='range']");
    let value = 0;
    setSlider(slider, value);
    while (value < 5)
    {
        await delay(1000);
        value += 0.5;
        setSlider(slider, value);
    }
}

main();
