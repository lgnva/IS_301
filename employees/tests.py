from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Employee


class EmployeeAdminTests(TestCase):
    def test_create_employee(self):
        self.client.force_login(get_user_model().objects.create_superuser("admin"))
        response = self.client.post(
            reverse("admin:employees_employee_add"),
            {
                "full_name": "Anna Petrova",
                "position": "Manager",
                "hired_at": "2026-09-03",
            },
        )
        self.assertRedirects(response, reverse("admin:employees_employee_changelist"))
        self.assertEqual(str(Employee.objects.get()), "Anna Petrova")


class PersonnelApiTests(TestCase):
    def test_staff_required(self):
        for url in ("/api/employees/", "/api/departments/"):
            self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_login(get_user_model().objects.create_user("reader"))
        for url in ("/api/employees/", "/api/departments/"):
            self.assertEqual(self.client.get(url).status_code, 403)
            self.assertEqual(self.client.post(url, {}).status_code, 403)

    def test_delete_department_preserves_employee(self):
        self.client.force_login(get_user_model().objects.create_superuser("admin"))
        department = self.client.post("/api/departments/", {"name": "Продажи"})
        self.assertEqual(department.status_code, 201)
        pk = department.json()["id"]
        employee = self.client.post(
            "/api/employees/",
            {
                "full_name": "Анна Петрова",
                "position": "Менеджер",
                "hired_at": "2026-09-03",
                "department": pk,
            },
        )
        self.assertEqual(employee.status_code, 201)
        self.assertEqual(employee.json()["department"], pk)
        self.assertEqual(self.client.delete(f"/api/departments/{pk}/").status_code, 204)
        result = self.client.get(f"/api/employees/{employee.json()['id']}/")
        self.assertEqual(result.status_code, 200)
        self.assertIsNone(result.json()["department"])

    def test_list_loads_departments_in_one_query(self):
        from rest_framework.test import APIClient

        from .models import Department

        api = APIClient()
        api.force_authenticate(get_user_model().objects.create_superuser("admin"))
        department = Department.objects.create(name="Продажи")
        Employee.objects.bulk_create(
            [
                Employee(
                    full_name=name,
                    position="Менеджер",
                    hired_at="2026-09-01",
                    department=department,
                )
                for name in ("Иван", "Анна")
            ]
        )
        with self.assertNumQueries(1):
            response = api.get("/api/employees/")
        self.assertEqual([row["department_name"] for row in response.data], ["Продажи", "Продажи"])

    def test_employee_log(self):
        with self.assertLogs("employees", level="INFO") as logs:
            employee = Employee.objects.create(
                full_name="Анна", position="Менеджер", hired_at="2026-09-01"
            )
            pk = employee.pk
            employee.delete()
        self.assertIn(f"Создан сотрудник id={pk}", logs.output[0])
        self.assertIn(f"Удалён сотрудник id={pk}", logs.output[1])
