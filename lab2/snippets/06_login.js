// Form Authentication: ввести правильные логин и пароль и нажать кнопку Login
// http://the-internet.herokuapp.com/login

function getElementByXPath(path)
{
    return document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
}

document.querySelector("#username").value = "tomsmith";
document.querySelector("#password").value = "SuperSecretPassword!";
getElementByXPath("//button[@type='submit']").click();
// дальше браузер переходит на /secure — сообщение «You logged into a secure area!»
