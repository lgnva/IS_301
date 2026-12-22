# IS_301 — Corporate IS

Учебный проект интернет-магазина. Администратор управляет сотрудниками и отделами. Дальше планируется добавить каталог, корзину и обработку заказов.

## Запуск в Docker Desktop

Включите Linux-контейнеры. При первом запуске выполните в PowerShell `Copy-Item .env.example .env -ErrorAction Stop`. Существующий .env сохраните. Задайте разные случайные значения для POSTGRES_PASSWORD и SECRET_KEY. Для каждого можно выполнить `python -c "import secrets; print(secrets.token_urlsafe(48))"`. В DATABASE_URL замените CHANGE_ME паролем. Для подключения с хоста используйте адрес 127.0.0.1 и POSTGRES_PORT, внутри сети Compose адрес базы задаётся автоматически как db:5432.

```powershell
docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py createsuperuser
docker compose exec web python manage.py test
```

Создавайте администратора только на новой базе. Откройте [админку](http://127.0.0.1:18000/admin/). При изменении WEB_PORT подставьте его в адрес. Проверяйте состояние через `docker compose ps`, журнал через `docker compose logs -f web`. Команда `docker compose down` сохраняет том pgdata. Ключ -v удаляет том вместе с базой.

Код приложений подключён из рабочей папки. Для нового приложения добавьте его каталог в volumes сервиса web. После изменения зависимостей пересоберите образ. Основные зависимости хранятся в requirements/base.txt, дополнительные для разработки в requirements/dev.txt.

## Ветки и проверки

Основная ветка разработки — develop. Создавайте feature/* от develop и возвращайте изменения через PR с merge-коммитом. Ветка main хранит стабильные версии. Для релиза создайте release/* от develop, для срочного исправления hotfix/* от main. Оба вида веток объединяйте с main и develop. Прямые и принудительные push в main и develop запрещены.

На компьютере разработчика установите проверки перед коммитом.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install pre-commit==4.7.0
.\.venv\Scripts\pre-commit install
.\.venv\Scripts\pre-commit run --all-files
```

## Лабораторная №2. API персонала

Для обновления проекта пересоберите образ и выполните миграции по инструкции выше. При занятом порте 5432 задайте POSTGRES_PORT=15432 в .env перед запуском Compose.

Войдите под администратором в /admin/ и откройте [список ресурсов](http://127.0.0.1:18000/api/) в том же браузере. Для запросов из PowerShell используйте curl.exe с паролем по запросу.

```powershell
curl.exe -u admin http://127.0.0.1:18000/api/employees/
curl.exe -u admin -d "name=Support" http://127.0.0.1:18000/api/departments/
```

Для обоих ресурсов GET возвращает список, POST создаёт запись. Добавьте идентификатор к адресу, например /api/departments/1/, для просмотра (GET), замены (PUT), частичного изменения (PATCH) или удаления (DELETE).

Для отдела обязательное поле name уникально, description необязательно. Для сотрудника укажите full_name, position и hired_at в формате ГГГГ-ММ-ДД. Поле department принимает идентификатор отдела или null. После удаления отдела сотрудники сохраняются.


## Настройки Django

manage.py загружает config.settings.dev. Для WSGI и ASGI по умолчанию используется config.settings.prod. Проверка production-настроек — `python manage.py check --deploy --settings=config.settings.prod`. Укажите домены в ALLOWED_HOSTS через запятую. Подключайте TRUST_HTTPS_PROXY=True только за доверенным прокси, который перезаписывает X-Forwarded-Proto. До публикации обеспечьте HTTPS на всех поддоменах для HSTS.

## Почему понадобилась новая база

При первом запуске Django уже создал auth_user и связал с ней журнал администрирования. После смены AUTH_USER_MODEL начальная миграция admin зависит от первой миграции accounts. Старая история показывает, что admin применена раньше своей новой зависимости. Простая замена настройки не переносит строки и внешние ключи.

Для учебного проекта использовали отдельную пустую базу. Сначала выгрузили сотрудников, отделы и пользователей через dumpdata. В новой базе применили миграции с accounts.User и загрузили данные через loaddata, заменив в копии метку auth.user на accounts.user. Исходная база осталась для отката. На чистой установке достаточно обычного migrate.

## Лабораторная №3. Диагностика

При LOG_LEVEL=INFO создание и удаление сотрудника через админку и API выводят в консоль действие и идентификатор. При WARNING эти сообщения скрыты. После изменения .env перезапустите сервер.

В режиме разработки откройте /api/employees/ в браузере после входа. На локальном адресе для HTML доступна Django Debug Toolbar. В production приложение и маршруты панели отключены.

Для проверки N+1 использовали CaptureQueriesContext и APIClient с force_authenticate, чтобы исключить запросы входа. В транзакции добавили к трём сотрудникам без отдела десять сотрудников одного отдела. Для тех же 13 строк и поля department_name обычный queryset сделал 11 запросов (список и 10 обращений к отделу). После select_related("department") остался 1 запрос с JOIN. Тестовые строки откатили.

## Лабораторная №5. Каталог

После сборки и миграций выполните `docker compose exec web python manage.py seed_catalog --images`. Команда обновляет демонстрационные записи по артикулу, поэтому используйте её до ручного редактирования цен и остатков. Иллюстрации сохраняются в media/. Повторный запуск не создаёт дубликатов.

Откройте [витрину](http://127.0.0.1:18000/) и попробуйте запросы «ноутбуки», «наушнеки», «ноутбук -Lenovo». PostgreSQL формирует search_vector автоматически. Для поиска созданы GIN-индексы, для подсказок используется pg_trgm. Список товаров без фильтров выполняет четыре SQL-запроса — количество, страницу и два уровня меню.

Покупатели регистрируются в /accounts/signup/. На каждый товар можно оставить один отзыв. В /admin/catalog/ доступны изменение цен, остатков и модерация отзывов.

- GET /api/catalog/categories/ — категории.
- GET /api/catalog/products/?in_stock=true&ordering=price — товары, по 20 на страницу. Фильтры q, category, price_min, price_max, in_stock, on_sale и ordering работают также на витрине.
- GET /api/catalog/products/nb-001/ — карточка товара.
- GET и POST /api/catalog/products/nb-001/reviews/ — просмотр и добавление отзыва. Для POST нужны авторизация, rating от 1 до 5 и text.

Проверка — `docker compose exec web python manage.py test`.

## Лабораторная №6. Корзина и заказы

После обновления выполните `docker compose up -d --build`, затем `docker compose exec web python manage.py migrate` и `docker compose exec web python manage.py setup_groups`. Создайте пользователя со статусом персонала, привяжите его к карточке сотрудника и назначьте группу «Менеджеры магазина». Управляйте статусами через действия в /admin/orders/order/.

Добавьте товар со страницы товара, войдите или зарегистрируйтесь, откройте /cart/ и выберите доставку. В /orders/ можно посмотреть историю и отменить новый заказ. Почта для разработки доступна в [Mailpit](http://127.0.0.1:18025/), письма не уходят внешним адресатам. Для Django 5.2 параметры SMTP берутся из той же конфигурации, что и MAILERS.

При отмене складской остаток восстанавливается. Использование промокода сохраняется, поскольку в этой акции лимит относится к числу оформлений. Это исключает многократное применение через отмену. Если заказ отменил сам магазин, покупателю можно выдать отдельную скидку.

### API и тесты

Выполните из корня проекта после пересборки контейнера.

```powershell
docker compose exec web python manage.py test --settings=config.settings.test
docker compose exec web coverage run manage.py test --settings=config.settings.test
docker compose exec web coverage report --fail-under=80
```

В лабораторной №6 прошёл 41 тест. Покрытие составило 85% (1107 операторов, 168 пропущено). Данные сохраняются в /tmp/polka.coverage внутри web. После пересоздания контейнера повторите измерение. Ускоренные настройки паролей предназначены исключительно для тестов.

Для получения пары JWT отправьте username и password на POST /api/auth/token/. Обновите access через POST /api/auth/token/refresh/ с полем refresh. Передавайте access в заголовке Authorization в формате Bearer. Для браузера доступна сессия Django.

- GET /api/cart/ возвращает корзину. POST /api/cart/items/ принимает product и quantity. Для изменения и удаления используйте PATCH и DELETE /api/cart/items/<product_id>/.
- GET /api/orders/ возвращает список заказов. Для POST передайте full_name, phone, email, delivery_method (pickup или courier), при доставке также address. Промокод передаётся в promo_code.
- Покупатель отменяет свой новый заказ через POST /api/orders/<id>/cancel/. Менеджер меняет status через POST /api/orders/<id>/status/.
- Защищённые API без авторизации теперь возвращают 401 вместо 403. При недостаточных правах у вошедшего пользователя возвращается 403. Чтение каталога остаётся публичным.

## Лабораторная №7. Локальный HTTPS-стенд

Стенд использует отдельные контейнеры, базу, тома и почту. Для первого запуска скопируйте .env.prod.example в .env.prod. Укажите версию из config/__init__.py в APP_VERSION. Замените SECRET_KEY и POSTGRES_PASSWORD разными случайными строками без специальных символов URL. Для каждого значения можно выполнить `python -c "import secrets; print(secrets.token_urlsafe(64))"`.

Создайте nginx/certs и выпустите локальный сертификат OpenSSL. В PowerShell на Windows можно использовать openssl.exe из Git for Windows.

```powershell
New-Item -ItemType Directory -Force nginx/certs
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' -keyout nginx/certs/localhost.key -out nginx/certs/localhost.crt
$dc = @('compose','-f','docker-compose.prod.yml','--env-file','.env.prod')
docker @dc up -d --build --wait
docker @dc exec web python manage.py check --deploy
docker @dc exec web python manage.py seed_catalog --images
docker @dc exec web python manage.py setup_groups
docker @dc exec web python manage.py createsuperuser
```

[Магазин](https://localhost/) использует самоподписанный сертификат, поэтому браузер может показать предупреждение. [Проверка версии и базы](https://localhost/healthz/) возвращает JSON. [Письма стенда](http://127.0.0.1:18026/) остаются локальными. Сайт разработки доступен отдельно на http://127.0.0.1:18000/.

Для отката между совместимыми версиями с уже собранными образами измените APP_VERSION в .env.prod, выполните `docker @dc up -d --no-build --wait` и проверьте /healthz/. Не пересобирайте старую версию из нового исходного кода. Перед сменой версии сохраните резервную копию.

```powershell
New-Item -ItemType Directory -Force backups
docker @dc exec -T db pg_dump -U shop -d shop -Fc -f /tmp/shop.dump
docker @dc cp db:/tmp/shop.dump backups/shop.dump
docker @dc cp backups/shop.dump db:/tmp/restore.dump
docker @dc exec -T db createdb -U shop shop_restore
docker @dc exec -T db pg_restore -U shop --exit-on-error -d shop_restore /tmp/restore.dump
docker @dc exec -T db psql -U shop -d shop_restore -c "SELECT count(*) FROM orders_order;"
```

Для повторной проверки выберите новое имя базы. Сравните число заказов и товаров с исходными данными. Файлы из тома media_data в дамп PostgreSQL не входят.

## Лабораторная №8. Каталог на React

Для локальной разработки нужен Node.js 24. В корне выполните `npm --prefix frontend ci`, затем `docker compose up -d --build`. Дождитесь сообщения Vite в `docker compose logs frontend`. Для новой базы выполните миграции и seed_catalog из раздела №5.

- [Витрина на React](http://localhost:5173/) читает данные через Vite. Для /api и /media прокси сохраняет исходный Host, чтобы ссылки на изображения и страницы открывались на том же порту.
- [Swagger UI](http://127.0.0.1:18000/api/docs/) и [схема](http://127.0.0.1:18000/api/schema/) доступны на порту Django. Корзина и оформление заказа пока работают на [Django-витрине](http://127.0.0.1:18000/).

```powershell
docker compose exec web python manage.py spectacular --validate --fail-on-warn --file /tmp/schema.yml
docker compose exec web python manage.py test --settings=config.settings.test
cd frontend
npm run api:types
npm run typecheck
npm run lint
npm test
npm run build
```

Команда api:types использует Django на порту 18000. Генератор запускается через npx отдельно от TypeScript проекта. После изменения API обновляйте и сохраняйте src/api/schema.d.ts вместе с кодом сервера.

### Как проверяли схему

1. Предупреждения spectacular для методов сериализатора и свойств товара указали на потерянные типы. Добавлены возвращаемые типы bool, int и float | None.
2. У корневой категории в ответе parent равен null. При сравнении с типизированными фикстурами стало видно, что одному string это значение не соответствует. У поля теперь allow_null=True.
3. В ответе GET отзывов находится массив. Компонент вызывает map, поэтому в описании действия указан ReviewSerializer(many=True) без пагинации. POST возвращает один отзыв.

### Ревью примера из части 9

| Проблема | Последствие и исправление |
| --- | --- |
| Импорт react-router-dom | Зависимость отсутствует. Link импортируем из react-router. |
| Параметры any | Опечатки в фильтрах проходят компиляцию. Используем ProductQuery из схемы. |
| useState([]) | Массив выводится как never[], поля товара недоступны. Тип результата даёт клиент API. |
| Запрос в эффекте | Повторный переход загружает данные заново. Используем общий кэш TanStack Query. |
| Пустые зависимости | Смена категории оставляет старые товары. Фильтры входят в queryKey. |
| Нет отмены запроса | Поздний ответ может подменить актуальную выдачу. Передаём signal в openapi-fetch. |
| Жёстко задан localhost:8000 | Запрос обходит прокси и не попадает в Django на порту 18000. Используем origin страницы. |
| Подстановка категории в строку | Спецсимволы меняют параметры. Клиент сериализует query. |
| Не проверяется статус | Ошибка 500 попадает в отрисовку списка. Показываем ошибку с повтором. |
| Ответ считается массивом | map вызывается у объекта пагинации. Берём results. |
| Сложение строк price | Получится склейка строк и только по текущей странице. Денежные итоги считает сервер. |
| Ключ по индексу | Сортировка привязывает состояние к другой карточке. Используем product.id. |
| Ссылка строится по id | Маршрут ожидает slug, числовой адрес даёт 404. |

Исправленный компонент находится в frontend/src/components/ProductList.tsx. Его загрузка, фильтры и повтор запроса проверяются через MSW в тестах страницы каталога.

## Лабораторная №9. Покупки и управление заказами

Запустите `docker compose up -d` и откройте http://localhost:5173/.
Добавьте книгу в корзину гостя, нажмите «Оформить заказ» и войдите.
После входа магазин перенесёт позиции на сервер и вернёт вас к оформлению.
Изменения цены видны в корзине. На странице товара можно оценить покупку и оставить отзыв.

В разделе `/orders` покупатель видит свои заказы, историю и доступные действия.
В `/manager/orders` менеджер фильтрует заказы по статусу и подтверждает переходы.
Для отмены менеджером нужен комментарий. Права и переходы проверяет сервер.

Учебная версия хранит JWT в localStorage. При XSS скрипт может прочитать оба токена.
Для развёртывания с refresh в HttpOnly cookie нужна также защита от CSRF,
поскольку браузер автоматически отправляет cookie при обновлении сессии.

### Проверка

Из каталога frontend выполните `npm ci`, `npm run build`, `npm run lint`, `npm test`
и `npx playwright install chromium --only-shell`. Для `npm run e2e` задайте в окружении
E2E_MANAGER_PASSWORD для локального пользователя manager. Нужна книга в наличии
в категории books. Каждый прогон создаёт покупателя и подтверждённый заказ в базе разработки.

### Ревью хука из части 8

Исправленный вариант находится в [useCart.ts](frontend/src/cart/useCart.ts).

1. Ручной fetch обходит контракт API. Используем типизированный PATCH.
2. Без завершающего слеша Django может перенаправить запрос с потерей тела.
3. Ключ token отсутствует. Общий клиент подставляет действующий access.
4. Без обновления JWT истечение access прерывает покупку.
5. fetch принимает HTTP 400 за успешный ответ. Ошибку передаём в onError.
6. any скрывает несовпадения с типом Cart.
7. Пустой кэш и отсутствующая позиция приводят к ошибке доступа. Проверяем данные и используем map.
8. Изменение объекта на месте портит снимок кэша. Создаём новый объект и массив.
9. Старый запрос может затереть изменение. Сначала отменяем загрузку.
10. Без снимка невозможно откатить количество при отказе сервера.
11. Инвалидация только при успехе оставляет устаревшие суммы после ошибки. Используем onSettled.
12. Для TanStack Query v5 передаём объект с queryKey вместо массива.

## Лабораторная №10. Книжный магазин на HTTPS

В .env.prod укажите APP_VERSION=1.2.0. Для локального сертификата используйте
инструкции раздела про HTTPS. Запуск из корня проекта в PowerShell

```powershell
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --wait
curl.exe -ksSf https://localhost/healthz/
$env:E2E_BASE_URL = 'https://localhost'
npm.cmd --prefix frontend run e2e
```

Команда с --wait ожидает в том числе успешного запроса nginx к /healthz/.
До запуска тестов задайте E2E_MANAGER_PASSWORD в окружении и подготовьте
manager с группой «Менеджеры магазина». Используйте только тестовый стенд.
Образы shop-web и shop-nginx получают одинаковый тег. Номер из VITE_APP_VERSION
попадает в клиент во время сборки. Секреты в VITE-переменных хранить нельзя.

### Размер сборки

В PowerShell задайте `$env:ANALYZE='1'`, выполните `npm.cmd --prefix frontend run build`
и откройте frontend/dist/stats.html. После проверки удалите переменную из сессии
командой `Remove-Item Env:ANALYZE`. Обычная сборка не публикует отчёт.

| Основной JS | КБ | gzip, КБ |
|---|---:|---:|
| До | 519,71 | 160,60 |
| После | 381,71 | 119,80 |

Три крупнейших модуля по renderedLength в отчёте — react-dom-client.production.js,
react-router/lib/router/router.js и react-router/lib/router/utils.js. Все нужны
при первом открытии для отрисовки и маршрутизации. Отложили страницы авторизации,
оформления, заказов и форму отзыва. Zod и React Hook Form вынесены из основного файла.
Наведение на ссылки входа и оформления запускает загрузку до перехода.
В Zod отключена динамическая компиляция, чтобы сохранить CSP без unsafe-eval.

### Откат и возврат

Проверьте совместимость схемы базы и сделайте резервную копию перед откатом.
В чистом рабочем дереве при наличии локальных образов обеих версий выполните

```powershell
git switch --detach v1.1.0
$env:APP_VERSION='1.1.0'
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --no-build --wait
curl.exe -ksSf https://localhost/healthz/
git switch --detach v1.2.0
$env:APP_VERSION='1.2.0'
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --no-build --wait
curl.exe -ksSf https://localhost/healthz/
Remove-Item Env:APP_VERSION
git switch develop
```

В 1.1.0 nginx использует стандартный образ и проксирует витрину Django.
Если изменить только APP_VERSION, новый Compose запросит отсутствующий shop-nginx:1.1.0.
Версия 1.2.0 поставляет SPA внутри собственного образа nginx.

### Ревью конфигурации из части 10

1. COPY всего проекта может отправить секреты в образ. Ограничиваем контекст.
2. Копирование исходников до зависимостей заставляет переустанавливать пакеты при каждом изменении.
3. npm install может менять дерево зависимостей. При сборке используем npm ci.
4. Одноэтапный образ сохраняет лишние инструменты Node и исходники.
5. Vite preview не предназначен для эксплуатации. Его стандартный порт 4173 расходится с EXPOSE 5173.
6. Абсолютный HTTP-адрес API указывает на машину посетителя и создаёт проблему смешанного содержимого.
7. Без копирования dist в nginx клиент не получит собранное приложение.
8. Без возврата index.html обновление страницы заказа приведёт к 404.
9. Долгий кэш HTML оставляет ссылки на удалённые файлы после обновления.
10. Для отсутствующего JS необходим 404. HTML вместо скрипта сорвёт запуск приложения.
11. Разрешения unsafe-inline, unsafe-eval и произвольных источников ослабляют CSP.
12. Заголовки уровня server могут перестать наследоваться в location со своим add_header.
13. Префикс /api без границы захватывает лишние адреса, а слеш в proxy_pass заменяет часть пути.
14. Без Host и X-Forwarded-Proto Django отклонит хост или сформирует HTTP-ссылки.
15. Нужны TLS, перенаправление HTTP, маршруты админки, проверки здоровья, статики и медиа.
