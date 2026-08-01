from django.db import models


class CompanyProfile(models.Model):
    """Singleton: the seller's own details printed on invoices/credit notes.

    Not part of the source schema (invoice_tables.xlsx has no company/org
    master) -- added so the print layout has somewhere to pull the header,
    bank details, terms, etc. from instead of hard-coding them.
    """

    name = models.CharField(max_length=200, default='Your Company Name')
    short_code = models.CharField(
        max_length=10, default='INV',
        help_text='Used as the prefix of the printed bill number, e.g. MM/2627/004',
    )
    address = models.TextField(blank=True)
    mobile = models.CharField(max_length=50, blank=True)
    email = models.CharField(max_length=100, blank=True)
    gstin = models.CharField(max_length=15, blank=True)

    bank_account_no = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=200, blank=True)
    bank_ifsc = models.CharField(max_length=20, blank=True)
    cheque_favour_name = models.CharField(max_length=200, blank=True)

    terms = models.TextField(
        blank=True, help_text='One term per line, numbered automatically on print.',
    )
    reverse_charge_applicable = models.BooleanField(default=False)
    footer_tagline = models.CharField(max_length=200, blank=True)
    signatory_label = models.CharField(max_length=100, default='Authorised Signatory')

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return self.name
