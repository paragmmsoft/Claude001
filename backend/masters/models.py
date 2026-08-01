from django.db import models


class ClientMaster(models.Model):
    client_code = models.CharField(max_length=10, unique=True)
    client_name = models.CharField(max_length=100, db_index=True)
    address1 = models.CharField(max_length=100, blank=True)
    address2 = models.CharField(max_length=100, blank=True)
    address3 = models.CharField(max_length=100, blank=True)
    city = models.CharField(max_length=50, blank=True)
    state = models.CharField(max_length=25, blank=True)
    country = models.CharField(max_length=5, blank=True, default='IN')
    pincode = models.CharField(max_length=10, blank=True)
    contact_no = models.CharField(max_length=100, blank=True)
    email = models.CharField(max_length=100, blank=True)
    pan = models.CharField(max_length=10, blank=True)
    gst = models.CharField(max_length=15, blank=True)

    class Meta:
        ordering = ['client_name']

    def __str__(self):
        return f'{self.client_code} - {self.client_name}'


class ItemMaster(models.Model):
    item_code = models.CharField(max_length=10, unique=True)
    item_name = models.CharField(max_length=100, db_index=True)
    item_type = models.CharField(max_length=10, blank=True)
    default_rate = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    hsn_code = models.CharField(max_length=15, blank=True)
    gst_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    class Meta:
        ordering = ['item_name']

    def __str__(self):
        return f'{self.item_code} - {self.item_name}'
