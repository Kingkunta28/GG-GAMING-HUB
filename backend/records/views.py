from decimal import Decimal
from django.db.models import DecimalField, IntegerField, Sum, Value
from django.db.models.functions import Coalesce
from django.http import HttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from .models import InventoryRecord
from .serializers import InventoryRecordSerializer
from .pdf_utils import generate_inventory_pdf


def aggregate_summary(queryset):
    money = DecimalField(max_digits=18, decimal_places=2)
    integer = IntegerField()
    return queryset.aggregate(
        total_investment=Coalesce(Sum("total_cost"), Value(Decimal("0.00")), output_field=money),
        total_revenue=Coalesce(Sum("revenue"), Value(Decimal("0.00")), output_field=money),
        total_profit=Coalesce(Sum("profit"), Value(Decimal("0.00")), output_field=money),
        total_qty_bought=Coalesce(Sum("qty_bought"), Value(0), output_field=integer),
        total_qty_sold=Coalesce(Sum("qty_sold"), Value(0), output_field=integer),
        total_qty_remaining=Coalesce(Sum("qty_remaining"), Value(0), output_field=integer),
    )

class InventoryRecordViewSet(ModelViewSet):
    queryset = InventoryRecord.objects.all()
    serializer_class = InventoryRecordSerializer
    search_fields = ["product"]
    ordering_fields = [
        "date", "product", "buying_price", "qty_bought", "selling_price",
        "qty_sold", "qty_remaining", "total_cost", "revenue", "profit", "created_at",
    ]
    ordering = ["-date", "-created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        start_date = parse_date(self.request.query_params.get("start_date", ""))
        end_date = parse_date(self.request.query_params.get("end_date", ""))
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        return queryset

    @action(detail=False, methods=["get"])
    def summary(self, request):
        return Response(aggregate_summary(self.filter_queryset(self.get_queryset())))

    @action(detail=False, methods=["get"], url_path="export-pdf")
    def export_pdf(self, request):
        queryset = self.filter_queryset(self.get_queryset()).order_by("-date", "-created_at")
        total_count = queryset.count()
        records = list(queryset[:30])
        summary = aggregate_summary(queryset)
        filters = {
            "search": request.query_params.get("search", "").strip(),
            "start_date": parse_date(request.query_params.get("start_date", "")),
            "end_date": parse_date(request.query_params.get("end_date", "")),
        }
        pdf = generate_inventory_pdf(records, summary, filters, total_count=total_count)
        response = HttpResponse(pdf.getvalue(), content_type="application/pdf")
        disposition = "inline" if request.query_params.get("preview", "").lower() == "true" else "attachment"
        filename = f"GG_Gaming_Hub_Inventory_One_Page_{timezone.localdate().isoformat()}.pdf"
        response["Content-Disposition"] = f'{disposition}; filename="{filename}"'
        return response
