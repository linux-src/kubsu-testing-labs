// Visibility: нажать Hide и определить, какие кнопки остались видимыми
// http://uitestingplayground.com/visibility

const ids = ["removedButton", "zeroWidthButton", "overlappedButton", "transparentButton",
             "invisibleButton", "notdisplayedButton", "offscreenButton"];

// элемент видим, если он есть в DOM, имеет размер, не скрыт стилями,
// находится в пределах окна и не перекрыт другим элементом
function visibility(id)
{
    const el = document.getElementById(id);
    if (!el) return "удалена из DOM";

    const style = getComputedStyle(el);
    if (style.display === "none") return "display: none";
    if (style.visibility === "hidden") return "visibility: hidden";
    if (style.opacity === "0") return "opacity: 0";

    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return "нулевой размер";
    if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return "за пределами экрана";

    // какой элемент реально лежит сверху в центре кнопки
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (top !== el && !el.contains(top)) return "перекрыта элементом #" + top.id;

    return "видима";
}

document.querySelector("#hideButton").click();
for (const id of ids)
    console.log(id.padEnd(20), "→", visibility(id));
