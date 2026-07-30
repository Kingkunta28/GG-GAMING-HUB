from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models

class InventoryRecord(models.Model):
    date = models.DateField()
    product = models.CharField(max_length=200)
    buying_price = models.DecimalField(max_digits=12, decimal_places=2)
    qty_bought = models.PositiveIntegerField()
    selling_price = models.DecimalField(max_digits=12, decimal_places=2)
    qty_sold = models.PositiveIntegerField(default=0)
    qty_remaining = models.PositiveIntegerField(default=0)
    total_cost = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    revenue = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    profit = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return f"{self.product} - {self.date}"

    def clean(self):
        if self.qty_sold > self.qty_bought:
            raise ValidationError({"qty_sold": "Quantity sold cannot be greater than quantity bought."})

    def save(self, *args, **kwargs):
        self.full_clean()
        buying = Decimal(self.buying_price)
        selling = Decimal(self.selling_price)
        self.qty_remaining = self.qty_bought - self.qty_sold
        self.total_cost = buying * self.qty_bought
        self.revenue = selling * self.qty_sold
        self.profit = self.revenue - self.total_cost
        super().save(*args, **kwargs)
