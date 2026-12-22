from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Employee


class EmployeeAdminTests(TestCase):
    def test_create_employee(self):
        self.client.force_login(get_user_model().objects.create_superuser("admin"))
        response = self.client.post(reverse("admin:employees_employee_add"), {
            "full_name": "Anna Petrova",
            "position": "Manager",
            "hired_at": "2026-09-03",
        })
        self.assertRedirects(response, reverse("admin:employees_employee_changelist"))
        self.assertEqual(str(Employee.objects.get()), "Anna Petrova")
