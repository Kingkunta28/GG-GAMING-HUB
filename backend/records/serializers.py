from rest_framework import serializers
from .models import InventoryRecord

class InventoryRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryRecord
        fields = "__all__"
        read_only_fields = (
            "id", "qty_remaining", "total_cost", "revenue", "profit",
            "created_at", "updated_at",
        )
        extra_kwargs = {
            "product": {"error_messages": {"blank": "Product name is required.", "required": "Product name is required."}},
            "date": {"error_messages": {"required": "Date is required."}},
            "buying_price": {"min_value": 0},
            "selling_price": {"min_value": 0},
            "qty_bought": {"min_value": 0},
            "qty_sold": {"min_value": 0},
        }

    def validate_product(self, value):
        if not value.strip():
            raise serializers.ValidationError("Product name is required.")
        return value.strip()

    def validate(self, attrs):
        bought = attrs.get("qty_bought", getattr(self.instance, "qty_bought", None))
        sold = attrs.get("qty_sold", getattr(self.instance, "qty_sold", 0))
        if bought is not None and sold > bought:
            raise serializers.ValidationError(
                {"qty_sold": "Quantity sold cannot be greater than quantity bought."}
            )
        return attrs
