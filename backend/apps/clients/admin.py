from django.contrib import admin

from apps.clients.models import Client


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ("full_name", "company_name", "phone", "email", "created_by", "is_deleted", "created_at")
    list_filter = ("is_deleted", "created_at")
    search_fields = ("full_name", "company_name", "phone", "email")
