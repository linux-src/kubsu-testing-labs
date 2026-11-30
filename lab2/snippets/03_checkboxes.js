// Checkboxes: поставить первый флажок и снять второй
// http://the-internet.herokuapp.com/checkboxes

const boxes = document.querySelectorAll("#checkboxes input[type='checkbox']");

// click() вместо checked = true, чтобы сработали события, как у настоящего пользователя
if (!boxes[0].checked) boxes[0].click();
if (boxes[1].checked) boxes[1].click();

console.log("checkbox 1:", boxes[0].checked, "checkbox 2:", boxes[1].checked);
