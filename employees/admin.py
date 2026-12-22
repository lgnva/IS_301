from django.contrib import admin

from .models import Department, Employee

admin.site.site_header = "Управление магазином"
admin.site.site_title = "Администрирование магазина"
admin.site.index_title = "Панель управления"


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    search_fields = ("name",)


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ("full_name", "position", "department", "hired_at")
    list_filter = ("department",)
    search_fields = ("full_name", "position")
