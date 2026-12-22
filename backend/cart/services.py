from catalog.models import Product
from django.core.exceptions import ValidationError
from django.db import transaction

from .models import Cart, CartItem

CART_SESSION_KEY = "cart_id"


def get_cart(request, create=False):
    """Корзина текущего посетителя. При create=False может вернуть None."""
    if request.user.is_authenticated:
        if create:
            return Cart.objects.get_or_create(user=request.user)[0]
        return Cart.objects.filter(user=request.user).first()

    cart_id = request.session.get(CART_SESSION_KEY)
    cart = Cart.objects.filter(pk=cart_id, user__isnull=True).first() if cart_id else None
    if cart is None and create:
        cart = Cart.objects.create()
        request.session[CART_SESSION_KEY] = cart.pk
    return cart


@transaction.atomic
def set_quantity(cart, product, quantity, *, strict=False):
    """Ставит количество товара в корзине, но не больше остатка. Возвращает итоговое."""
    Cart.objects.select_for_update().get(pk=cart.pk)
    if quantity > 0 and not Product.objects.active().filter(pk=product.pk).exists():
        raise ValidationError("Товар снят с продажи.")
    if strict and quantity > product.stock:
        raise ValidationError(f"В наличии только {product.stock} шт.")
    if strict and quantity > 3:
        raise ValidationError("Не больше трёх экземпляров одного издания.")
    quantity = min(quantity, product.stock)
    if quantity <= 0:
        CartItem.objects.filter(cart=cart, product=product).delete()
        return 0
    CartItem.objects.update_or_create(cart=cart, product=product, defaults={"quantity": quantity})
    cart.save(update_fields=["updated_at"])
    return quantity


@transaction.atomic
def add_to_cart(cart, product, quantity=1, *, strict=False):
    Cart.objects.select_for_update().get(pk=cart.pk)
    current = cart.items.filter(product=product).values_list("quantity", flat=True).first() or 0
    return set_quantity(cart, product, current + quantity, strict=strict)


@transaction.atomic
def merge_carts(source, target):
    """Переносит товары из корзины гостя в корзину пользователя и удаляет корзину гостя."""
    for item in source.items.select_related("product"):
        if Product.objects.active().filter(pk=item.product_id).exists():
            add_to_cart(target, item.product, item.quantity)
    source.delete()
