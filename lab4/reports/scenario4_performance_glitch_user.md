# Сценарий 4: performance_glitch_user (в столбце «Время» — сколько ждали)

| № | Шаг | Ожидаемый результат | Фактический результат | Время, с | Статус |
|---|---|---|---|---|---|
| 1 | Вход (ждём, пока отлагает) | Открыт каталог: Products | Открыт каталог: Products | 6.0 | PASS |
| 2 | Открыть описание первого товара | Sauce Labs Backpack | Sauce Labs Backpack | 0.1 | PASS |
| 3 | Добавить в корзину | в корзине 1 | в корзине 1 | 0.0 | PASS |
| 4 | Вернуться к списку товаров (опять лагает) | Products | Products | 5.1 | PASS |
| 5 | Сортировка Price (low to high) | Sauce Labs Onesie, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Backpack, Sauce Labs Fleece Jacket | Sauce Labs Onesie, Sauce Labs Bike Light, Sauce Labs Bolt T-Shirt, Test.allTheThings() T-Shirt (Red), Sauce Labs Backpack, Sauce Labs Fleece Jacket | 5.0 | PASS |
| 6 | Добавить товар за $49.99 | Sauce Labs Fleece Jacket: «Add to cart» → «Remove», в корзине 2 | Sauce Labs Fleece Jacket: «Add to cart» → «Remove», в корзине 2 | 0.1 | PASS |
| 7 | Reset App State | Корзина: 0 | Корзина: 0 | 1.0 | PASS |
| 8 | Выйти | Открыта страница входа | Открыта страница входа | 1.3 | PASS |

Шагов: 8, не прошло: 0.
