from django.db.models import Exists, OuterRef
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from .filters import ProductFilter
from .models import Category, Product, Review
from .serializers import CategorySerializer, ProductSerializer, ReviewSerializer
from .services import reviewable


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.AllowAny]
    queryset = Category.objects.select_related("parent")

    def get_queryset(self):
        return super().get_queryset().storefront()

    serializer_class = CategorySerializer
    lookup_field = "slug"
    pagination_class = None


class CatalogPagination(PageNumberPagination):
    page_size = 12

    def get_paginated_response(self, data):
        response = super().get_paginated_response(data)
        query = self.request.query_params.get("q", "").strip()
        if not data and query:
            response.data["suggestion"] = (
                Product.objects.active().similar_to(query).values("name", "slug").first()
            )
        return response

    def get_paginated_response_schema(self, schema):
        result = super().get_paginated_response_schema(schema)
        result["properties"]["suggestion"] = {
            "type": "object",
            "nullable": True,
            "required": ["name", "slug"],
            "properties": {"name": {"type": "string"}, "slug": {"type": "string"}},
        }
        return result


class ReviewPagination(PageNumberPagination):
    page_size = 3


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.AllowAny]
    pagination_class = CatalogPagination
    serializer_class = ProductSerializer
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend]
    filterset_class = ProductFilter

    def get_queryset(self):
        return (
            Product.objects.active()
            .select_related("category__parent")
            .with_rating()
            .annotate(can_review=Exists(reviewable(self.request.user).filter(pk=OuterRef("pk"))))
            .order_by("-created_at")
        )

    @extend_schema(methods=["GET"], responses=ReviewSerializer(many=True), filters=False)
    @extend_schema(methods=["POST"], request=ReviewSerializer, responses={201: ReviewSerializer})
    @action(
        pagination_class=ReviewPagination,
        detail=True,
        methods=["get", "post"],
        permission_classes=[permissions.IsAuthenticatedOrReadOnly],
    )
    def reviews(self, request, slug=None):
        product = self.get_object()
        if request.method == "GET":
            reviews = product.reviews.filter(is_published=True).select_related("author")
            page = self.paginate_queryset(reviews.order_by("-created_at", "-pk"))
            return self.get_paginated_response(ReviewSerializer(page, many=True).data)

        if not product.can_review:
            if product.reviews.filter(author=request.user).exists():
                raise serializers.ValidationError("Вы уже оставили отзыв на этот товар.")
            raise serializers.ValidationError({"detail": "Сначала получите книгу."})

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review, created = Review.objects.get_or_create(
            product=product, author=request.user, defaults=serializer.validated_data
        )
        if not created:
            raise serializers.ValidationError("Вы уже оставили отзыв на этот товар.")
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("products", ProductViewSet, basename="product")

urlpatterns = router.urls
