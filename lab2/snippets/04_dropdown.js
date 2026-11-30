// Dropdown: выбрать Option 1, через 5 секунд — Option 2
// http://the-internet.herokuapp.com/dropdown

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

function selectOption(value)
{
    const select = document.querySelector("#dropdown");
    select.value = value;
    // программная смена value не вызывает событие сама — генерируем его
    select.dispatchEvent(new Event("change", { bubbles: true }));
    console.log("Выбрано:", select.options[select.selectedIndex].text);
}

async function main()
{
    selectOption("1");
    await delay(5000);
    selectOption("2");
}

main();
