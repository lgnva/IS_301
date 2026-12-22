from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    corporate_fields = (("Корпоративные данные", {"fields": ("phone", "employee")}),)
    fieldsets = BaseUserAdmin.fieldsets + corporate_fields
    add_fieldsets = BaseUserAdmin.add_fieldsets + corporate_fields
    list_display = ("username", "last_name", "first_name", "employee", "is_staff")
    autocomplete_fields = ("employee",)
