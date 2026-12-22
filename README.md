# IS_301 — Corporate IS

Учебный проект интернет-магазина. В первой версии администратор ведёт справочник сотрудников. Дальше планируется добавить каталог, корзину и обработку заказов.

## Запуск в PowerShell

Понадобятся Python 3.13 и запущенный Docker Desktop с Linux-контейнерами.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env -ErrorAction Stop
```

Копируйте шаблон только при первом запуске. Задайте в .env разные случайные значения POSTGRES_PASSWORD и DJANGO_SECRET_KEY. Для каждого можно выполнить `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

```powershell
docker compose up -d --wait
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py createsuperuser
.\.venv\Scripts\python manage.py runserver
```

Откройте http://127.0.0.1:8000/admin/ и добавьте сотрудников в разделе Employees. Проверьте записи в PostgreSQL и запустите тесты во втором терминале.

```powershell
docker compose exec db psql -U corporate_is -d corporate_is -c "SELECT * FROM employees_employee;"
.\.venv\Scripts\python manage.py test
```

Для остановки нажмите Ctrl+C в терминале сервера и выполните `docker compose down`. Данные сохранятся в томе pgdata.

