import io
from decimal import Decimal

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from PIL import Image, ImageDraw

from catalog.models import Category, Product

CATEGORIES = [
    # (slug, название, slug родителя)
    ("books", "Книги", None),
    ("programming", "Программирование", "books"),
    ("business", "Бизнес-литература", "books"),
]

# (артикул, категория, название, цена, старая цена, остаток, описание)
PRODUCTS = [
    (
        "BK-001",
        "programming",
        "Книга «Чистый код»",
        "1290",
        None,
        30,
        "Роберт Мартин о том, как писать код, который легко читать и сопровождать.",
    ),
    (
        "BK-002",
        "programming",
        "Книга «Django 5 в примерах»",
        "2490",
        "2990",
        12,
        "Пошаговое создание веб-приложений на Django: блог, магазин, платформа.",
    ),
    (
        "BK-003",
        "programming",
        "Книга «Изучаем SQL»",
        "1590",
        None,
        0,
        "Основы языка запросов, соединения таблиц, транзакции и индексы.",
    ),
    (
        "BK-004",
        "programming",
        "Книга «Docker. Практическое руководство»",
        "1890",
        None,
        9,
        "Контейнеры, образы, тома и сети: как упаковать приложение и запустить его везде.",
    ),
    (
        "BK-005",
        "programming",
        "Книга «Высоконагруженные приложения»",
        "2790",
        None,
        7,
        "Мартин Клеппман о базах данных, репликации и распределённых системах.",
    ),
    (
        "BK-006",
        "business",
        "Книга «Цель. Процесс непрерывного улучшения»",
        "990",
        None,
        22,
        "Бизнес-роман о теории ограничений и управлении производством.",
    ),
    (
        "BK-007",
        "business",
        "Книга «Канбан»",
        "1190",
        "1490",
        10,
        "Как наладить поток задач в команде и сократить время выполнения.",
    ),
    (
        "BK-008",
        "business",
        "Книга «Проект Феникс»",
        "1390",
        None,
        15,
        "Роман об ИТ-отделе, DevOps и о том, почему релизы ломаются по пятницам.",
    ),
]

COLORS = {
    "classic": "#946343",
    "programming": "#e64980",
    "business": "#868e96",
}


def make_image(sku, category):
    # Draw oversized silhouettes for smooth edges after downsampling.
    i = int(sku.split("-")[-1])
    color = [COLORS[category], "#3856ac", "#c15a3b", "#267f78", "#6750a4"][i % 5]
    ink, paper = "#19243a", "#faf8ee"
    image = Image.new("RGB", (800, 500), "#eff2f5")
    draw = ImageDraw.Draw(image)
    draw.ellipse((211, 414, 589, 440), fill="#d9dee4")

    def box(coords, fill, radius=18):
        draw.rounded_rectangle(coords, radius, fill)

    box((269, 71, 536, 423), ink, 8)
    box((275, 67, 530, 414), paper, 7)
    box((269, 55, 524, 405), color, 6)
    draw.rectangle((285, 55, 290, 405), fill=ink)
    draw.text((316, 95), "FIELD NOTES", fill=paper, font_size=26)
    draw.text((317, 136), sku, fill=paper, font_size=17)
    for j in range(6):
        x = 315 + 27 * j
        box((x, 215 + (j * i * 27) % 110, x + 18, 370), paper, 8)
    image = image.resize((600, 375), Image.Resampling.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return ContentFile(buffer.getvalue(), name=f"{sku.lower()}.png")


class Command(BaseCommand):
    help = "Заполняет каталог демонстрационными категориями и товарами (можно запускать повторно)"

    def add_arguments(self, parser):
        parser.add_argument("--images", action="store_true", help="сгенерировать картинки товаров")

    @transaction.atomic
    def handle(self, *args, **options):
        categories = {}
        for slug, name, parent_slug in CATEGORIES:
            categories[slug], _ = Category.objects.update_or_create(
                slug=slug, defaults={"name": name, "parent": categories.get(parent_slug)}
            )

        created_count = 0
        for sku, category_slug, name, price, old_price, stock, description in PRODUCTS:
            product, created = Product.objects.update_or_create(
                sku=sku,
                defaults={
                    "category": categories[category_slug],
                    "name": name,
                    "slug": sku.lower(),
                    "price": Decimal(price),
                    "old_price": Decimal(old_price) if old_price else None,
                    "stock": stock,
                    "description": description,
                },
            )
            created_count += created
            if options["images"] and not product.image:
                product.image.save(f"{sku.lower()}.png", make_image(sku, category_slug))

        self.stdout.write(
            self.style.SUCCESS(
                f"Категорий: {len(categories)}, товаров: {len(PRODUCTS)} (новых {created_count})"
            )
        )
