from django.db.models import Exists, OuterRef
from orders.models import OrderItem

from .models import Product, Review


def reviewable(user):
    if not user.is_authenticated:
        return Product.objects.none()
    received = OrderItem.objects.filter(
        order__user=user, order__status="delivered", product_id=OuterRef("pk")
    )
    written = Review.objects.filter(author=user, product_id=OuterRef("pk"))
    return Product.objects.filter(Exists(received), ~Exists(written))
