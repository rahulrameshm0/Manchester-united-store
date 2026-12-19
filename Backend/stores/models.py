from django.db import models


class StoreLocation(models.Model):
    """A physical Manchester United store / Click & Collect pick-up point."""

    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=160, unique=True)
    address_line1 = models.CharField(max_length=200)
    address_line2 = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=100)
    postcode = models.CharField(max_length=20)
    country = models.CharField(max_length=60, default="United Kingdom")
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    # List of {"day": "Mon–Fri", "hours": "10:00 – 20:00"} entries.
    opening_hours = models.JSONField(default=list, blank=True)
    # Human-readable list such as ["Click & Collect", "Kit printing"].
    services = models.JSONField(default=list, blank=True)
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    is_flagship = models.BooleanField(default=False)
    pickup_enabled = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_flagship", "name"]

    def __str__(self):
        return f"{self.name}, {self.city}"

    @property
    def full_address(self):
        parts = [
            self.address_line1,
            self.address_line2,
            self.city,
            self.postcode,
            self.country,
        ]
        return ", ".join(part for part in parts if part)
