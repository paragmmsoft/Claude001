from django.conf import settings
from django.db import models

from masters.models import ClientMaster, ItemMaster


class TcCd(models.TextChoices):
    INVOICE = 'IN', 'Invoice'
    SALES_RETURN = 'SR', 'Sales Return'


class GstType(models.TextChoices):
    INTRASTATE = 'S', 'Same state (SGST + CGST)'
    INTERSTATE = 'I', 'Interstate (IGST)'
    UNION_TERRITORY = 'U', 'Union territory (CGST + UTGST)'


class NumberSequence(models.Model):
    """Tracks the last-used tc_no per (fy_yr, rgn_cd, tc_cd) for atomic numbering."""

    fy_yr = models.CharField(max_length=4)
    rgn_cd = models.CharField(max_length=5)
    tc_cd = models.CharField(max_length=2, choices=TcCd.choices)
    last_no = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ('fy_yr', 'rgn_cd', 'tc_cd')


class TrxnMast(models.Model):
    tc_cd = models.CharField(max_length=2, choices=TcCd.choices)
    fy_yr = models.CharField(max_length=4)
    rgn_cd = models.CharField(max_length=5)
    tc_no = models.PositiveIntegerField()

    client = models.ForeignKey(ClientMaster, on_delete=models.PROTECT, related_name='transactions')
    inv_date = models.DateField()

    against_invoice = models.ForeignKey(
        'self', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='returns', limit_choices_to={'tc_cd': TcCd.INVOICE},
    )
    against_no = models.CharField(max_length=20, blank=True)

    no_line = models.PositiveIntegerField(default=0)
    last_line_no = models.PositiveIntegerField(default=0)
    remark = models.TextField(blank=True)

    line_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    gst_type = models.CharField(max_length=1, choices=GstType.choices, default=GstType.INTRASTATE)
    gst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    igst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    sgst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    cgst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    ugst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    rnd_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    oth_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    net_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='transactions',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('tc_cd', 'fy_yr', 'rgn_cd', 'tc_no')
        ordering = ['-inv_date', '-tc_no']

    @property
    def doc_no(self):
        return f'{self.tc_cd}/{self.fy_yr}/{self.rgn_cd}/{self.tc_no:06d}'

    def __str__(self):
        return self.doc_no


class LineType(models.TextChoices):
    NORMAL = 'N', 'Normal'
    REMARK = 'R', 'Remark'


class TrxnLine(models.Model):
    header = models.ForeignKey(TrxnMast, on_delete=models.CASCADE, related_name='lines')
    line_no = models.PositiveIntegerField()
    line_type = models.CharField(max_length=1, choices=LineType.choices, default=LineType.NORMAL)

    item = models.ForeignKey(ItemMaster, on_delete=models.PROTECT, null=True, blank=True, related_name='+')
    default_desc = models.TextField(blank=True)
    extra_desc = models.TextField(blank=True)

    qty = models.DecimalField(max_digits=14, decimal_places=3, default=0)
    rate = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    hsn_code = models.CharField(max_length=15, blank=True)

    gst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    igst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    sgst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    cgst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    ugst_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    rnd_amt = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    line_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    class Meta:
        ordering = ['line_no']
        unique_together = ('header', 'line_no')
