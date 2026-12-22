# IS_301 — Corporate IS

Учебный проект интернет-магазина. Администратор управляет сотрудниками и отделами. Дальше планируется добавить каталог, корзину и обработку заказов.

## Запуск в PowerShell

Понадобятся Python 3.13 и запущенный Docker Desktop с Linux-контейнерами.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env -ErrorAction Stop
```

Копируйте шаблон только при первом запуске. Задайте в .env разные случайные значения POSTGRES_PASSWORD и SECRET_KEY. Замените CHANGE_ME в DATABASE_URL значением POSTGRES_PASSWORD. Для каждого секрета можно выполнить `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

```powershell
docker compose up -d --wait
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py createsuperuser
.\.venv\Scripts\python manage.py runserver 127.0.0.1:18000 --noreload --nothreading
```

Откройте http://127.0.0.1:18000/admin/ и добавьте сотрудников в разделе «Персонал». Проверьте записи в PostgreSQL и запустите тесты во втором терминале.

```powershell
docker compose exec db psql -U corporate_is -d corporate_is -c "SELECT * FROM employees_employee;"
.\.venv\Scripts\python manage.py test
```

Для остановки нажмите Ctrl+C в терминале сервера и выполните `docker compose down`. Данные сохранятся в томе pgdata.


## Лабораторная №2. API персонала

Для обновления проекта установите зависимости и выполните миграции по инструкции выше. При занятом порте 5432 задайте POSTGRES_PORT=15432 в .env перед запуском Compose.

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
