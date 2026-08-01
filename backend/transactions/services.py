from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.db import transaction

from .models import GstType, NumberSequence

TWO_PLACES = Decimal('0.01')


def financial_year(date):
    """Indian FY (Apr-Mar) as a 4-digit code, e.g. 2025-08-01 -> '2526'."""
    year = date.year if date.month >= 4 else date.year - 1
    return f'{year % 100:02d}{(year + 1) % 100:02d}'


def next_transaction_number(fy_yr, rgn_cd, tc_cd):
    """Atomically allocate the next tc_no for (fy_yr, rgn_cd, tc_cd)."""
    with transaction.atomic():
        seq, _ = NumberSequence.objects.select_for_update().get_or_create(
            fy_yr=fy_yr, rgn_cd=rgn_cd, tc_cd=tc_cd,
        )
        seq.last_no += 1
        seq.save(update_fields=['last_no'])
        return seq.last_no


def _round2(value):
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def compute_line_tax(qty, rate, gst_rate, gst_type):
    """Compute amount + GST split for one line. Returns Decimal fields."""
    qty = Decimal(qty)
    rate = Decimal(rate)
    gst_rate = Decimal(gst_rate)

    amount = _round2(qty * rate)
    gst_amt = _round2(amount * gst_rate / Decimal(100))

    igst_amt = sgst_amt = cgst_amt = ugst_amt = Decimal('0.00')
    if gst_type == GstType.INTERSTATE:
        igst_amt = gst_amt
    elif gst_type == GstType.UNION_TERRITORY:
        cgst_amt = _round2(gst_amt / 2)
        ugst_amt = gst_amt - cgst_amt
    else:  # INTRASTATE
        sgst_amt = _round2(gst_amt / 2)
        cgst_amt = gst_amt - sgst_amt

    line_amount = amount + gst_amt

    return {
        'amount': amount,
        'gst_amt': gst_amt,
        'igst_amt': igst_amt,
        'sgst_amt': sgst_amt,
        'cgst_amt': cgst_amt,
        'ugst_amt': ugst_amt,
        'rnd_amt': Decimal('0.00'),
        'line_amount': line_amount,
    }


def compute_header_totals(line_rows):
    """Sum per-line tax dicts (as produced by compute_line_tax) into header totals."""
    fields = ['amount', 'gst_amt', 'igst_amt', 'sgst_amt', 'cgst_amt', 'ugst_amt', 'line_amount']
    totals = {f: sum((row[f] for row in line_rows), Decimal('0.00')) for f in fields}

    raw_net = totals['line_amount']
    rounded_net = raw_net.quantize(Decimal('1'), rounding=ROUND_HALF_UP)
    rnd_amt = rounded_net - raw_net

    return {
        'line_amount': totals['amount'],
        'gst_amt': totals['gst_amt'],
        'igst_amt': totals['igst_amt'],
        'sgst_amt': totals['sgst_amt'],
        'cgst_amt': totals['cgst_amt'],
        'ugst_amt': totals['ugst_amt'],
        'rnd_amt': rnd_amt,
        'net_amt': rounded_net,
    }


def default_region_code():
    return getattr(settings, 'DEFAULT_REGION_CODE', 'HO')
