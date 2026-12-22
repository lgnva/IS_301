from rest_framework.permissions import IsAdminUser
from rest_framework.viewsets import ModelViewSet

from .models import Department, Employee
from .serializers import DepartmentSerializer, EmployeeSerializer


class EmployeeViewSet(ModelViewSet):
    name = "Сотрудники"
    permission_classes = [IsAdminUser]
    queryset = Employee.objects.select_related("department").order_by("id")
    serializer_class = EmployeeSerializer


class DepartmentViewSet(ModelViewSet):
    name = "Отделы"
    permission_classes = [IsAdminUser]
    queryset = Department.objects.order_by("name")
    serializer_class = DepartmentSerializer

