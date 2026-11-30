# Сценарий 5: error_user

| № | Шаг | Ожидаемый результат | Фактический результат | Время, с | Статус |
|---|---|---|---|---|---|
| 1 | Вход под error_user | Открыт каталог: Products | Открыт каталог: Products | 1.0 | PASS |
| 2 | Добавить «Sauce Labs Backpack» | Sauce Labs Backpack: «Add to cart» → «Remove», в корзине 1 | Sauce Labs Backpack: «Add to cart» → «Remove», в корзине 1 | 0.1 | PASS |
| 3 | Добавить «Sauce Labs Bike Light» | Sauce Labs Bike Light: «Add to cart» → «Remove», в корзине 2 | Sauce Labs Bike Light: «Add to cart» → «Remove», в корзине 2 | 0.1 | PASS |
| 4 | Добавить «Sauce Labs Bolt T-Shirt» | Sauce Labs Bolt T-Shirt: «Add to cart» → «Remove», в корзине 3 | Sauce Labs Bolt T-Shirt: «Add to cart» → «Add to cart», в корзине 2 | 0.1 | **FAIL** |
| 5 | Добавить «Sauce Labs Fleece Jacket» | Sauce Labs Fleece Jacket: «Add to cart» → «Remove», в корзине 4 | Sauce Labs Fleece Jacket: «Add to cart» → «Add to cart», в корзине 2 | 0.0 | **FAIL** |
| 6 | Добавить «Sauce Labs Onesie» | Sauce Labs Onesie: «Add to cart» → «Remove», в корзине 5 | Sauce Labs Onesie: «Add to cart» → «Remove», в корзине 3 | 0.1 | **FAIL** |
| 7 | Добавить «Test.allTheThings() T-Shirt (Red)» | Test.allTheThings() T-Shirt (Red): «Add to cart» → «Remove», в корзине 6 | Test.allTheThings() T-Shirt (Red): «Add to cart» → «Add to cart», в корзине 3 | 0.1 | **FAIL** |
| 8 | Проверить, что добавились все | в корзине 6 | в корзине 3 | 0.0 | **FAIL** |
| 9 | Убрать «Sauce Labs Backpack» | «Remove» → «Add to cart» | «Remove» → «Remove» | 0.0 | **FAIL** |
| 10 | Убрать «Sauce Labs Bike Light» | «Remove» → «Add to cart» | «Remove» → «Remove» | 0.1 | **FAIL** |
| 11 | Убрать «Sauce Labs Bolt T-Shirt» | «Remove» → «Add to cart» | «Add to cart» → «Add to cart» | 0.1 | **FAIL** |
| 12 | Убрать «Sauce Labs Fleece Jacket» | «Remove» → «Add to cart» | «Add to cart» → «Add to cart» | 0.1 | **FAIL** |
| 13 | Убрать «Sauce Labs Onesie» | «Remove» → «Add to cart» | «Remove» → «Remove» | 0.0 | **FAIL** |
| 14 | Убрать «Test.allTheThings() T-Shirt (Red)» | «Remove» → «Add to cart» | «Add to cart» → «Add to cart» | 0.0 | **FAIL** |
| 15 | Проверить, что всё убралось | в корзине 0 | в корзине 3 | 0.0 | **FAIL** |
| 16 | Открыть корзину |  | Sauce Labs Backpack, Sauce Labs Bike Light, Sauce Labs Onesie | 0.1 | **FAIL** |
| 17 | Checkout, ввести test / autotest / 123 | test / autotest / 123 | test /  / 123 | 0.2 | **FAIL** |
| 18 | Continue | Total: $0.00 | Total: $51.81 | 0.1 | **FAIL** |
| 19 | Finish | Thank you for your order! | Остались на странице checkout-step-two.html | 0.5 | **FAIL** |
| 20 | Reset App State | Корзина: 0 | Корзина: 0 | 1.0 | PASS |
| 21 | Выйти | Открыта страница входа | Открыта страница входа | 1.4 | PASS |

Шагов: 21, не прошло: 16.
