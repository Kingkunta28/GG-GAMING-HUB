from django.contrib import admin
from .models import InventoryRecord

@admin.register(InventoryRecord)
class InventoryRecordAdmin(admin.ModelAdmin):
    list_display = (
        "date", "product", "buying_price", "qty_bought", "selling_price",
        "qty_sold", "qty_remaining", "total_cost", "revenue", "profit",
    )
    search_fields = ("product",)
    list_filter = ("date",)
    ordering = ("-date", "-created_at")
    readonly_fields = ("qty_remaining", "total_cost", "revenue", "profit", "created_at", "updated_at")
