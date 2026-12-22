from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, serializers
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import BasePermission, IsAuthenticated

from .models import Category, Product, Review
from .serializers import ReviewSerializer


class IsManager(BasePermission):
    message = "Доступно только сотруднику магазина."

    def has_permission(self, request, view):
        return request.user.has_perm("orders.change_order") and request.user.has_perm(
            view.permission
        )


class BookSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.storefront())
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=1)
    stock = serializers.IntegerField(min_value=0, max_value=1000000)
    image = serializers.ImageField(required=False)

    class Meta:
        model = Product
        fields = [
            "id",
            "sku",
            "slug",
            "name",
            "description",
            "category",
            "binding",
            "price",
            "stock",
            "image",
        ]

    def validate_image(self, image):
        if image.size > 5 * 1024 * 1024 or image.image.format not in {"JPEG", "PNG", "WEBP"}:
            raise serializers.ValidationError("Нужен JPEG, PNG или WebP до 5 МБ.")
        return image

    def validate(self, attrs):
        if not self.instance and not attrs.get("image"):
            raise serializers.ValidationError({"image": "Выберите обложку."})
        if (
            self.instance
            and self.instance.old_price
            and attrs.get("price", self.instance.price) >= self.instance.old_price
        ):
            raise serializers.ValidationError(
                {"price": f"Цена должна быть ниже {self.instance.old_price} ₽."}
            )
        return attrs


class BookList(generics.ListCreateAPIView):
    queryset = Product.objects.active().order_by("-created_at", "-pk")
    permission_classes = [IsAuthenticated, IsManager]
    serializer_class = BookSerializer
    parser_classes = [MultiPartParser]

    @property
    def permission(self):
        return "catalog.add_product" if self.request.method == "POST" else "catalog.view_product"


class BookDetail(generics.RetrieveUpdateAPIView):
    queryset = Product.objects.active()
    permission_classes = [IsAuthenticated, IsManager]
    permission = "catalog.change_product"
    serializer_class = BookSerializer
    parser_classes = [MultiPartParser]
    http_method_names = ["get", "patch", "head", "options"]


class PendingSerializer(ReviewSerializer):
    book = serializers.CharField(source="product.name", read_only=True)

    class Meta(ReviewSerializer.Meta):
        fields = ReviewSerializer.Meta.fields + ["book"]


class PendingReviews(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsManager]
    permission = "catalog.change_review"
    queryset = Review.objects.filter(
        is_published=False, rejected=False, product__in=Product.objects.active()
    ).select_related("author", "product")
    serializer_class = PendingSerializer


class DecisionSerializer(serializers.ModelSerializer):
    approve = serializers.BooleanField(write_only=True, required=True)

    class Meta:
        model = Review
        fields = ["id", "approve"]

    def update(self, instance, validated_data):
        instance.is_published = validated_data["approve"]
        instance.rejected = not instance.is_published
        instance.save(update_fields=["is_published", "rejected"])
        return instance


class ModerateReview(generics.UpdateAPIView):
    permission_classes = PendingReviews.permission_classes
    permission = "catalog.change_review"
    queryset = PendingReviews.queryset
    serializer_class = DecisionSerializer
    http_method_names = ["put", "options"]

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    def get_object(self):
        return get_object_or_404(self.get_queryset().select_for_update(), pk=self.kwargs["pk"])
