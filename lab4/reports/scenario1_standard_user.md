# Сценарий 1: покупка под standard_user

| № | Шаг | Ожидаемый результат | Фактический результат | Время, с | Статус |
|---|---|---|---|---|---|
| 1 | Вход под standard_user | Открыт каталог: Products | Открыт каталог: Products | 1.5 | PASS |
| 2 | Сортировка Name (Z to A) | Test.allTheThings() T-Shirt (Red), Sauce Labs Onesie, Sauce Labs Fleece Jacket, Sauce Labs Bolt T-Shirt, Sauce Labs Bike Light, Sauce Labs Backpack | Test.allTheThings() T-Shirt (Red), Sauce Labs Onesie, Sauce Labs Fleece Jacket, Sauce Labs Bolt T-Shirt, Sauce Labs Bike Light, Sauce Labs Backpack | 0.1 | PASS |
| 3 | Добавить второй товар | Sauce Labs Onesie: «Add to cart» → «Remove», в корзине 1 | Sauce Labs Onesie: «Add to cart» → «Remove», в корзине 1 | 0.1 | PASS |
| 4 | Сортировка Price (low to high) | Sauce Labs Onesie, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Backpack, Sauce Labs Fleece Jacket | Sauce Labs Onesie, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Backpack, Sauce Labs Fleece Jacket | 0.1 | PASS |
| 5 | Добавить третий товар | Sauce Labs Bolt T-Shirt: «Add to cart» → «Remove», в корзине 2 | Sauce Labs Bolt T-Shirt: «Add to cart» → «Remove», в корзине 2 | 0.1 | PASS |
| 6 | Сортировка Price (high to low) | Sauce Labs Fleece Jacket, Sauce Labs Backpack, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Bike Light, Sauce Labs Onesie | Sauce Labs Fleece Jacket, Sauce Labs Backpack, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Bike Light, Sauce Labs Onesie | 0.1 | PASS |
| 7 | Добавить второй с конца | Sauce Labs Bike Light: «Add to cart» → «Remove», в корзине 3 | Sauce Labs Bike Light: «Add to cart» → «Remove», в корзине 3 | 0.2 | PASS |
| 8 | Сортировка Name (A to Z) | Sauce Labs Backpack, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Sauce Labs Fleece Jacket, Sauce Labs Onesie, Test.allTheThings() T-Shirt (Red) | Sauce Labs Backpack, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Sauce Labs Fleece Jacket, Sauce Labs Onesie, Test.allTheThings() T-Shirt (Red) | 0.0 | PASS |
| 9 | Добавить последний товар | Test.allTheThings() T-Shirt (Red): «Add to cart» → «Remove», в корзине 4 | Test.allTheThings() T-Shirt (Red): «Add to cart» → «Remove», в корзине 4 | 0.1 | PASS |
| 10 | Открыть корзину | Sauce Labs Onesie, Sauce Labs Bolt T-Shirt, Sauce Labs Bike Light, Test.allTheThings() T-Shirt (Red) | Sauce Labs Onesie, Sauce Labs Bolt T-Shirt, Sauce Labs Bike Light, Test.allTheThings() T-Shirt (Red) | 0.1 | PASS |
| 11 | Открыть описание второго товара в корзине | Sauce Labs Bolt T-Shirt | Sauce Labs Bolt T-Shirt | 0.1 | PASS |
| 12 | Удалить этот товар | «Remove» → «Add to cart», в корзине 3 | «Remove» → «Add to cart», в корзине 3 | 0.1 | PASS |
| 13 | Вернуться в корзину | Sauce Labs Onesie, Sauce Labs Bike Light, Test.allTheThings() T-Shirt (Red) | Sauce Labs Onesie, Sauce Labs Bike Light, Test.allTheThings() T-Shirt (Red) | 0.1 | PASS |
| 14 | Открыть описание товара за $9.99 | Sauce Labs Bike Light | Sauce Labs Bike Light | 0.1 | PASS |
| 15 | Удалить этот товар | «Remove» → «Add to cart», в корзине 2 | «Remove» → «Add to cart», в корзине 2 | 0.1 | PASS |
| 16 | Вернуться в корзину | Sauce Labs Onesie, Test.allTheThings() T-Shirt (Red) | Sauce Labs Onesie, Test.allTheThings() T-Shirt (Red) | 0.1 | PASS |
| 17 | Checkout, ввести test / autotest / 123 | test / autotest / 123 | test / autotest / 123 | 0.2 | PASS |
| 18 | Continue, проверить total | Total: $25.90 | Total: $25.90 | 0.1 | PASS |
| 19 | Finish, проверить сообщение | Thank you for your order! | Thank you for your order! | 0.6 | PASS |
| 20 | Reset App State | Корзина: 0 | Корзина: 0 | 1.0 | PASS |
| 21 | Выйти | Открыта страница входа | Открыта страница входа | 1.3 | PASS |

Шагов: 21, не прошло: 0.
