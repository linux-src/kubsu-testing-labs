// Sortable Data Tables: отсортировать таблицы по имени, через 5 секунд — по зарплате (столбец Due)
// http://the-internet.herokuapp.com/tables

function delay(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

// клик по заголовку столбца сортирует таблицу (плагин tablesorter)
async function sortBy(headerText)
{
    const tables = document.querySelectorAll("table.tablesorter");
    for (const table of tables)
    {
        const th = [...table.querySelectorAll("thead th")].find(h => h.textContent.trim() === headerText);
        th.click();
    }
    // tablesorter переставляет строки не мгновенно, а через setTimeout
    await delay(200);
    for (const table of tables)
    {
        const th = [...table.querySelectorAll("thead th")].find(h => h.textContent.trim() === headerText);
        const values = [...table.querySelectorAll("tbody tr")].map(r => r.cells[th.cellIndex].textContent);
        console.log(table.id, headerText, values.join(", "));
    }
}

async function main()
{
    await sortBy("First Name");
    await delay(5000);
    await sortBy("Due");
}

main();
