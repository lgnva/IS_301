from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from orders.models import Order

from catalog.models import Category, Product, Review

from .seed_catalog import CATEGORIES, PRODUCTS, make_image

EXTRA = [
    ("Мастер и Маргарита", "Михаил Булгаков"),
    ("Евгений Онегин", "Александр Пушкин"),
    ("Белые ночи", "Фёдор Достоевский"),
    ("Отцы и дети", "Иван Тургенев"),
    ("Гранатовый браслет", "Александр Куприн"),
    ("Герой нашего времени", "Михаил Лермонтов"),
    ("Алые паруса", "Александр Грин"),
    ("Детство", "Лев Толстой"),
    ("Чайка", "Антон Чехов"),
    ("Обыкновенная история", "Иван Гончаров"),
    ("Мёртвые души", "Николай Гоголь"),
    ("Левша", "Николай Лесков"),
    ("Горе от ума", "Александр Грибоедов"),
    ("Снегурочка", "Александр Островский"),
    ("Записки охотника", "Иван Тургенев"),
    ("Капитанская дочка", "Александр Пушкин"),
]


class Command(BaseCommand):
    help = "Заполняет локальную базу учебными книгами и пользователями"

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Демонстрационные аккаунты разрешены только на стенде разработки.")
        call_command("setup_groups")
        cats = {}
        for slug, name, parent in [*CATEGORIES, ("classic", "Русская классика", "books")]:
            cats[slug], _ = Category.objects.get_or_create(
                slug=slug, defaults={"name": name, "parent": cats.get(parent)}
            )
        books = []
        extra = [
            (
                f"BK-{n:03}",
                "classic",
                name,
                450 + n * 27,
                None,
                n,
                f"{author}. Русская классика. Серия «Домашняя библиотека».",
            )
            for n, (name, author) in enumerate(EXTRA, 9)
        ]
        for n, (sku, cat, name, price, old, qty, desc) in enumerate([*PRODUCTS, *extra]):
            book, _ = Product.objects.get_or_create(
                sku=sku,
                defaults=dict(
                    name=name,
                    category=cats[cat],
                    slug=sku.lower(),
                    description=desc,
                    price=price,
                    old_price=old,
                    stock=qty,
                    binding="soft" if n % 2 else "hard",
                ),
            )
            if not book.image:
                book.image.save(sku.lower() + ".png", make_image(sku, cat))
            books.append(book)

        def account(login, password):
            user, created = get_user_model().objects.get_or_create(
                username=login, defaults={"email": login + "@example.com"}
            )
            if created:
                user.set_password(password)
                user.save()
            elif not user.check_password(password):
                raise CommandError("Имя демо-пользователя занято. Используйте отдельную базу.")
            return user

        reader = account("reader_demo", "Read-Polka-26!")
        editor = account("editor_demo", "Edit-Polka-26!")
        editor.groups.add(Group.objects.get(name="Менеджеры магазина"))

        def order(user, book, status):
            if not user.orders.filter(items__product=book).exists():
                obj = Order.objects.create(
                    user=user,
                    status=status,
                    subtotal=book.price,
                    total=book.price,
                    full_name="Анна Иванова",
                    phone="+70000000000",
                    email=user.email,
                )
                obj.items.create(product=book, price=book.price, quantity=1, product_name=book.name)

        order(reader, books[0], "delivered")
        order(reader, books[-1], "new")
        for i, text in enumerate(
            [
                "Разборы помогли разобраться в примерах.",
                "Хорошая книга для обсуждения в команде.",
                "Перечитал главы о тестах.",
                "Удобно возвращаться к отдельным главам.",
                "Понравились примеры рефакторинга.",
            ]
        ):
            user, _ = get_user_model().objects.get_or_create(
                username=f"book_club_{i}", defaults={"password": "!"}
            )
            if user.has_usable_password():
                continue
            order(user, books[0], "delivered")
            Review.objects.get_or_create(
                author=user,
                product=books[0],
                defaults=dict(rating=4 + i % 2, text=text, is_published=i < 4),
            )
        self.stdout.write(f"Книг в каталоге: {len(books)}")
