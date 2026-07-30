from decimal import Decimal
import re
from rest_framework import status
from rest_framework.test import APITestCase
from .models import InventoryRecord

class InventoryRecordTests(APITestCase):
    url = "/api/records/"
    data = {
        "date": "2026-07-30", "product": "PS5 Controller",
        "buying_price": "120000.00", "qty_bought": 5,
        "selling_price": "150000.00", "qty_sold": 2,
    }

    def test_create_and_automatic_calculations(self):
        response = self.client.post(self.url, self.data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        record = InventoryRecord.objects.get()
        self.assertEqual(record.qty_remaining, 3)
        self.assertEqual(record.total_cost, Decimal("600000.00"))
        self.assertEqual(record.revenue, Decimal("300000.00"))
        self.assertEqual(record.profit, Decimal("-300000.00"))

    def test_rejects_sold_over_bought(self):
        data = {**self.data, "qty_sold": 6}
        response = self.client.post(self.url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Quantity sold cannot be greater", str(response.data))

    def test_update(self):
        record = InventoryRecord.objects.create(**self.data)
        response = self.client.patch(f"{self.url}{record.id}/", {"qty_sold": 3}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        record.refresh_from_db()
        self.assertEqual(record.qty_remaining, 2)

    def test_delete(self):
        record = InventoryRecord.objects.create(**self.data)
        response = self.client.delete(f"{self.url}{record.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(InventoryRecord.objects.exists())

    def test_summary_totals(self):
        InventoryRecord.objects.create(**self.data)
        response = self.client.get(f"{self.url}summary/")
        self.assertEqual(response.data["total_qty_bought"], 5)
        self.assertEqual(Decimal(response.data["total_investment"]), Decimal("600000"))

    def test_empty_summary_returns_zeros(self):
        response = self.client.get(f"{self.url}summary/")
        for value in response.data.values():
            self.assertEqual(Decimal(str(value)), Decimal("0"))

    def test_pdf_export_returns_downloadable_pdf(self):
        InventoryRecord.objects.create(**self.data)
        response = self.client.get(f"{self.url}export-pdf/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertIn("attachment", response["Content-Disposition"])
        self.assertTrue(response.content.startswith(b"%PDF"))

    def test_pdf_preview_and_empty_state(self):
        response = self.client.get(f"{self.url}export-pdf/?preview=true")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("inline", response["Content-Disposition"])
        self.assertTrue(response.content.startswith(b"%PDF"))

    def test_search_and_date_filters_apply_to_summary(self):
        InventoryRecord.objects.create(**self.data)
        InventoryRecord.objects.create(
            **{**self.data, "date": "2026-06-01", "product": "Gaming Mouse", "qty_bought": 2}
        )
        response = self.client.get(
            f"{self.url}summary/?search=controller&start_date=2026-07-01&end_date=2026-07-31"
        )
        self.assertEqual(response.data["total_qty_bought"], 5)

    def test_pdf_with_over_thirty_long_records_stays_one_page(self):
        for index in range(35):
            InventoryRecord.objects.create(
                **{
                    **self.data,
                    "product": f"Extra Long Gaming Accessory Product Name Number {index} With Details",
                    "date": f"2026-07-{(index % 28) + 1:02d}",
                }
            )
        response = self.client.get(f"{self.url}export-pdf/")
        page_objects = re.findall(rb"/Type\s*/Page\b", response.content)
        self.assertEqual(len(page_objects), 1)
        self.assertIn("One_Page", response["Content-Disposition"])
