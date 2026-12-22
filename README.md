# Полка · книжный магазин

Итоговый проект на React 19, TypeScript, React Router 8, Django 5.2, DRF и PostgreSQL 16.
Витрина и рабочее место сотрудника работают в одном SPA. Django ведёт учёт остатков,
заказов и отзывов. Каталог ограничен разделом «Книги» и его подразделами.
Вариант — книжный магазин, модуль М1 «Отзывы и рейтинг».

## Запуск с нуля

Для демонстрации нужны Git, Docker Desktop с Compose v2 и Python 3.13.
Запустите Docker Desktop и выполните в PowerShell в папке, где ещё нет IS_301.

```powershell
git clone https://github.com/lgnva/IS_301.git
cd IS_301
git switch --detach v2.0
python -X utf8 scripts/demo.py
docker compose -p polka-demo logs -f frontend
```

Дождитесь сообщения Vite ready. Ctrl+C завершит просмотр логов, контейнеры продолжат работу.
Откройте [витрину](http://localhost:15173/), [Swagger](http://127.0.0.1:18080/api/docs/)
или [Mailpit](http://localhost:18028/). При первом запуске нужны интернет и свободные
порты 15173, 18080, 15439 и 18028. Скрипт создаёт локальный .env, запускает БД и Django,
применяет миграции, вызывает seed_demo, запускает npm ci и Vite. Для остановки
выполните `docker compose -p polka-demo down` без удаления томов.

| Роль | Логин | Пароль для локального стенда |
|---|---|---|
| Покупатель | reader_demo | Read-Polka-26! |
| Сотрудник | editor_demo | Edit-Polka-26! |

Учебные учётные записи общедоступны. Не используйте их на публичном сервере.
Команда seed_demo работает только при DEBUG=True. Повторный запуск сохраняет
существующие книги и заказы. Для новой демонстрации модуля зарегистрируйте
покупателя и последовательно доведите его заказ до статуса «Доставлен».

## Сценарии для защиты

1. Гость ищет «КАНБАН», выбирает категорию, переплёт и сортировку. Скопируйте URL в новую вкладку.
2. Гость добавляет книгу и перезагружает страницу. Позиции остаются в localStorage.
3. Покупатель регистрируется либо входит. Сервер объединяет корзины и пересчитывает цены.
4. Покупатель оформляет самовывоз или доставку. В заказе допускается до трёх экземпляров каждого издания в пределах остатка.
5. Покупатель открывает историю и отменяет собственный новый заказ. Остатки восстанавливаются.
6. Покупатель открывает [«Чистый код»](http://localhost:15173/products/bk-001), нажимает «Показать ещё» и ставит звёзды клавишами Tab и стрелками. У reader_demo уже есть полученная книга.
7. Сотрудник открывает «Рабочее место» → «Модерация». Одобрение публикует отзыв и меняет рейтинг, отклонение убирает его из очереди.
8. Сотрудник выбирает статус в списке заказов и выполняет доступный переход. При отмене нужен комментарий.
9. Сотрудник добавляет книгу с уникальными артикулом и адресом, загружает PNG, JPEG или WebP до 5 МБ и проверяет предпросмотр. Сохранение открывает карточку.
10. Сотрудник меняет цену и остаток через «Книги» → «Изменить». Покупателю адрес /manager/books показывает «Нет доступа».

## Устройство и расширения

- **Р1. TypeScript** — strict, типы запросов и ответов в frontend/src/api/schema.d.ts из OpenAPI. Обновление при запущенном API на порту 18000 — `npm --prefix frontend run api:types`.
- **Р4. Vitest и Testing Library** — MSW подменяет HTTP. Store.test.tsx проверяет хуки, router.test.tsx — защиту маршрута, ReviewForm.test.tsx — клавиатуру и сообщение сервера.
- **Р5. Playwright** — регистрация, поиск, перенос гостевой корзины, покупка, обновление кабинета, подтверждение менеджером и отказ в доступе покупателю.
- **Р6. Разбиение кода** — React Router lazy для рабочего места, авторизации и заказов, React.lazy и Suspense для отзыва. В лабораторной №10 основной файл уменьшился с 519,71 до 381,71 КБ. После добавления функций итогового проекта он занимает около 386 КБ. Сравнить файлы можно командой npm run build.

Контексты учётной записи и корзины находятся в frontend/src/Store.tsx, хуки useCover и useDocumentTitle отвечают за предпросмотр и заголовки. TanStack Query хранит данные и обновляет их после изменений. Изменение количества оптимистическое с откатом.
JWT хранятся в localStorage, поэтому при XSS доступны скрипту. Клиент объединяет параллельные обновления токена в один запрос.

Правила проверяются на сервере. backend/orders/services.py блокирует товарные строки в транзакции,
проверяет количество и остаток, фиксирует цену из БД. backend/catalog/services.py проверяет доставку и отсутствие отзыва. Уникальность пары «автор — товар» защищена ограничением БД. Оценки скрытых отзывов не учитываются.

## Проверки

Из корня после запуска демостенда

```powershell
docker compose -p polka-demo exec web python manage.py check
docker compose -p polka-demo exec web python manage.py makemigrations --check
docker compose -p polka-demo exec web python manage.py test
docker compose -p polka-demo exec web python manage.py spectacular --validate --fail-on-warn --file /tmp/schema.yml
docker compose -p polka-demo exec frontend npm run lint -- --deny-warnings
docker compose -p polka-demo exec frontend npm run build
docker compose -p polka-demo exec frontend npm test
```

Для браузерных тестов нужен Node.js 24 на компьютере. Подготовка из корня

```powershell
cd frontend
npm ci
npx playwright install chromium --only-shell
$env:E2E_BASE_URL='http://localhost:15173'
$env:E2E_MANAGER_LOGIN='editor_demo'
$env:E2E_MANAGER_PASSWORD='Edit-Polka-26!'
npm run e2e
```

Каждый прогон создаёт тестового покупателя и подтверждает его заказ. Для проверки поиска нужна книга «Канбан» в наличии.

### Запуск без контейнеров приложений

Создайте в PostgreSQL 16 отдельную базу UTF-8. Пользователю нужны права на создание
расширения pg_trgm и тестовой базы. Из корня в первом терминале PowerShell

```powershell
cd backend
Copy-Item .env.example .env
# Укажите свой DATABASE_URL и новый SECRET_KEY в .env
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py seed_demo
.\.venv\Scripts\python manage.py runserver 127.0.0.1:18000
```

Во втором терминале из корня

```powershell
cd frontend
npm ci
npm run dev
```

Откройте http://localhost:5173/. Vite проксирует /api и /media. Для прямого доступа
скопируйте frontend/.env.example в frontend/.env и укажите VITE_API_URL.
В режиме разработки CORS разрешает localhost и 127.0.0.1 на порту фронтенда.

## API

Адреса указаны относительно корня сервера. Для закрытых операций отправляйте
`Authorization: Bearer <access>`. Чужой заказ скрыт за 404, нехватка прав даёт 403,
нарушение бизнес-правил — 400. В списках используется параметр page.

| Метод | Путь | Кто | Назначение |
|---|---|---|---|
| POST | /api/auth/register/ | Все | Регистрация |
| POST | /api/auth/token/ | Все | Вход по username и password |
| POST | /api/auth/token/refresh/ | Владелец refresh | Обновление JWT |
| GET | /api/auth/me/ | Вошедший | Профиль и is_manager |
| GET | /api/catalog/categories/ и /api/catalog/categories/{slug}/ | Все | Разделы и отдельная категория |
| GET | /api/catalog/products/ | Все | Каталог по 12 книг, q, category, binding, price_min, price_max, in_stock, on_sale, ordering |
| GET | /api/catalog/products/{slug}/ | Все | Карточка, рейтинг и can_review |
| GET | /api/catalog/products/{slug}/reviews/ | Все | Одобренные отзывы по 3 |
| POST | /api/catalog/products/{slug}/reviews/ | Получатель книги | Отправка на модерацию |
| GET | /api/cart/ | Вошедший | Своя корзина |
| POST | /api/cart/items/ | Вошедший | Добавление позиции |
| PATCH, DELETE | /api/cart/items/{product_id}/ | Вошедший | Количество, удаление |
| POST | /api/cart/merge/ | Вошедший | Перенос гостевых позиций |
| GET, POST | /api/orders/ | Вошедший | Свои заказы или оформление, сотруднику доступен весь список с фильтром status |
| GET | /api/orders/{id}/ | Владелец, сотрудник | Детали и история |
| POST | /api/orders/{id}/cancel/ | Владелец | Отмена |
| POST | /api/orders/{id}/status/ | Сотрудник | Смена статуса |
| GET, POST | /api/staff/books/ | Сотрудник | Список и создание с обложкой multipart |
| GET, PATCH | /api/staff/books/{id}/ | Сотрудник | Чтение и редактирование multipart |
| GET | /api/staff/reviews/ | Сотрудник | Очередь модерации |
| PUT | /api/staff/reviews/{id}/ | Сотрудник | Решение по отзыву |
| GET, POST | /api/employees/ и /api/departments/ | Права модели Django | Служебные справочники и создание |
| GET, PUT, PATCH, DELETE | /api/employees/{id}/ и /api/departments/{id}/ | Права модели Django | Чтение, изменение и удаление |
| GET | /api/schema/ и /api/docs/ | Все | Контракт и Swagger UI |
| GET | /healthz/ | Все | База и версия |

### Примеры тел запросов

Добавление книги в корзину через POST /api/cart/items/ (подставьте id из каталога)

```json
{"product":1,"quantity":2}
```

Самовывоз через POST /api/orders/

```json
{"full_name":"Анна Иванова","phone":"+79130000000","email":"anna@example.com","delivery_method":"pickup"}
```

Отзыв через POST /api/catalog/products/bk-001/reviews/

```json
{"rating":5,"text":"Понравились примеры рефакторинга."}
```

Одобрение через PUT /api/staff/reviews/{id}/

```json
{"approve":true}
```
