// Text Input: ввести текст в поле, нажать кнопку и убедиться, что её название поменялось
// http://uitestingplayground.com/textinput

const NEW_NAME = "Autotest";

const input = document.querySelector("#newButtonName");
const button = document.querySelector("#updatingButton");

// страница меняет имя кнопки, только если пришли ОБА события: input (как при наборе
// с клавиатуры) и change (при потере фокуса). Одного присвоения value недостаточно.
input.focus();
input.value = NEW_NAME;
input.dispatchEvent(new Event("input", { bubbles: true }));
input.dispatchEvent(new Event("change", { bubbles: true }));

button.click();

if (button.textContent === NEW_NAME)
    console.log("PASS: кнопка называется", button.textContent);
else
    console.error("FAIL: кнопка называется", button.textContent);
