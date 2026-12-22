from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from orders.models import Order
from PIL import Image
from rest_framework.test import APITestCase

from .models import Category, Product, Review


class PlatformTests(APITestCase):
    url = "/api/catalog/products/book/"
    checkout = dict(
        full_name="Анна Иванова",
        phone="+79135551122",
        delivery_method="pickup",
        email="a@example.org",
    )

    @classmethod
    def setUpTestData(cls):
        call_command("setup_groups")
        cls.reader = get_user_model().objects.create_user("reader")
        cls.editor = get_user_model().objects.create_user("editor")
        cls.editor.groups.add(Group.objects.get(name="Менеджеры магазина"))
        cls.cat = Category.objects.create(slug="books", name="Книги")
        cls.book = Product.objects.create(
            name="Стихи", sku="ST", slug="book", price=420, stock=8, category=cls.cat
        )

    def setUp(self):
        self.client.force_authenticate(self.reader)

    def purchase(self):
        self.client.post("/api/cart/items/", {"product": self.book.pk})
        return self.client.post(
            "/api/orders/", {**self.checkout, "total": 1, "price": 0, "status": "delivered"}
        )

    def test_staff_guard(self):
        for url in ["/api/staff/books/", "/api/staff/reviews/"]:
            self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/staff/books/").status_code, 401)

    def test_limit(self):
        r = self.client.post("/api/cart/items/", {"product": self.book.pk, "quantity": 4})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.client.get("/api/cart/").data["count"], 0)

    def test_atomic_checkout(self):
        self.client.post("/api/cart/items/", {"product": self.book.pk})
        self.reader.cart.items.update(quantity=4)
        self.assertEqual(self.client.post("/api/orders/", self.checkout).status_code, 400)
        self.assertFalse(Order.objects.exists())
        self.book.refresh_from_db()
        self.assertEqual(self.book.stock, 8)
        self.assertEqual(self.reader.cart.items.get().quantity, 4)

    def test_client_price_and_phase_ignored(self):
        r = self.purchase()
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data["total"], "420.00")
        self.assertEqual(r.data["status"], "new")

    def test_forbidden_transition(self):
        pk = self.purchase().data["id"]
        self.client.force_authenticate(self.editor)
        r = self.client.post(f"/api/orders/{pk}/status/", {"status": "delivered"})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Order.objects.get(pk=pk).status, "new")

    def test_no_review_before_receipt(self):
        self.purchase()
        self.assertFalse(self.client.get(self.url).data["can_review"])
        r = self.client.post(self.url + "reviews/", {"text": "Тест", "rating": 5})
        self.assertEqual(r.status_code, 400)
        self.assertFalse(Review.objects.exists())

    def test_verified_review(self):
        self.purchase()
        Order.objects.update(status="delivered")
        self.assertTrue(self.client.get(self.url).data["can_review"])
        url = self.url + "reviews/"
        body = {"text": "Рекомендую", "rating": 5, "is_published": True}
        self.assertEqual(self.client.post(url, body).status_code, 201)
        self.assertEqual(self.client.post(url, body).status_code, 400)
        self.assertEqual(self.client.get(url).data["count"], 0)
        pk = Review.objects.get().pk
        moderate = f"/api/staff/reviews/{pk}/"
        self.assertEqual(self.client.put(moderate, {"approve": True}).status_code, 403)
        self.client.force_authenticate(self.editor)
        self.assertEqual(self.client.put(moderate, {"approve": True}).status_code, 200)
        self.assertEqual(self.client.get(url).data["count"], 1)
        self.assertEqual(self.client.get(self.url).data["rating"], 5)

    def test_reject(self):
        review = Review.objects.create(product=self.book, author=self.reader, rating=2, text="Тест")
        self.client.force_authenticate(self.editor)
        url = "/api/staff/reviews/"
        self.assertEqual(self.client.put(f"{url}{review.pk}/", {"approve": False}).status_code, 200)
        self.assertEqual(self.client.get(url).data["count"], 0)
        self.assertIsNone(self.client.get(self.url).data["rating"])

    def test_create_and_patch(self):
        self.client.force_authenticate(self.editor)
        stream = BytesIO()
        Image.new("RGB", (20, 30)).save(stream, "PNG")
        data = dict(
            name="Рассказы",
            slug="tales",
            sku="TA",
            stock=4,
            category=self.cat.pk,
            price="640",
            image=SimpleUploadedFile("test.png", stream.getvalue(), "image/png"),
        )
        with TemporaryDirectory() as media, self.settings(MEDIA_ROOT=media):
            r = self.client.post("/api/staff/books/", data, format="multipart")
            self.assertEqual(r.status_code, 201, r.data)
            pk = r.data["id"]
            self.assertEqual(
                self.client.patch(
                    f"/api/staff/books/{pk}/", {"price": "710"}, format="multipart"
                ).status_code,
                200,
            )
            book = self.client.get("/api/catalog/products/tales/").data
            self.assertEqual(book["price"], "710.00")
            self.assertTrue(book["image"])
