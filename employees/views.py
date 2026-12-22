from rest_framework.viewsets import ModelViewSet

from .models import Department, Employee
from .permissions import StrictDjangoModelPermissions
from .serializers import DepartmentSerializer, EmployeeSerializer


class EmployeeViewSet(ModelViewSet):
    name = "Сотрудники"
    permission_classes = [StrictDjangoModelPermissions]
    pagination_class = None
    queryset = Employee.objects.select_related("department").order_by("id")
    serializer_class = EmployeeSerializer


class DepartmentViewSet(ModelViewSet):
    name = "Отделы"
    permission_classes = [StrictDjangoModelPermissions]
    pagination_class = None
    queryset = Department.objects.order_by("name")
    serializer_class = DepartmentSerializer
