from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from core.models import CompanyProfile
from masters.models import ItemMaster
from masters.serializers import ClientMasterSerializer, ItemMasterSerializer

from .models import LineType, TcCd, TrxnLine, TrxnMast
from .services import compute_header_totals, compute_line_tax, financial_year, next_transaction_number


class TrxnLineInputSerializer(serializers.Serializer):
    line_type = serializers.ChoiceField(choices=LineType.choices, default=LineType.NORMAL)
    item = serializers.PrimaryKeyRelatedField(
        queryset=ItemMaster.objects.all(), required=False, allow_null=True,
    )
    extra_desc = serializers.CharField(required=False, allow_blank=True, default='')
    qty = serializers.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0'))
    rate = serializers.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))

    def validate(self, attrs):
        if attrs.get('line_type', LineType.NORMAL) == LineType.NORMAL and not attrs.get('item'):
            raise serializers.ValidationError('item is required for a normal line.')
        return attrs


class TrxnLineSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.item_name', read_only=True, default='')
    gst_rate = serializers.DecimalField(
        source='item.gst_rate', max_digits=5, decimal_places=2, read_only=True, default=Decimal('0'),
    )

    class Meta:
        model = TrxnLine
        fields = [
            'id', 'line_no', 'line_type', 'item', 'item_name', 'default_desc', 'extra_desc',
            'qty', 'rate', 'amount', 'hsn_code', 'gst_rate', 'gst_amt', 'igst_amt', 'sgst_amt',
            'cgst_amt', 'ugst_amt', 'rnd_amt', 'line_amount',
        ]


class TrxnMastSerializer(serializers.ModelSerializer):
    """Read/write serializer for both Invoices (tc_cd=IN) and Sales Returns (tc_cd=SR).

    The concrete tc_cd is supplied by the view via serializer context, keeping
    numbering/GST logic identical for both document types.
    """

    lines = TrxnLineSerializer(many=True, read_only=True)
    line_items = TrxnLineInputSerializer(many=True, write_only=True)
    client_detail = ClientMasterSerializer(source='client', read_only=True)
    doc_no = serializers.CharField(read_only=True)
    print_no = serializers.SerializerMethodField()
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    def get_print_no(self, obj):
        short_code = CompanyProfile.load().short_code
        return f'{short_code}/{obj.fy_yr}/{obj.tc_no:03d}'

    class Meta:
        model = TrxnMast
        fields = [
            'id', 'tc_cd', 'fy_yr', 'rgn_cd', 'tc_no', 'doc_no', 'print_no',
            'client', 'client_detail', 'inv_date',
            'against_invoice', 'against_no',
            'no_line', 'remark', 'gst_type',
            'line_amount', 'gst_amt', 'igst_amt', 'sgst_amt', 'cgst_amt', 'ugst_amt',
            'rnd_amt', 'oth_amt', 'net_amt',
            'created_by_name', 'created_at',
            'lines', 'line_items',
        ]
        read_only_fields = [
            'id', 'tc_cd', 'fy_yr', 'rgn_cd', 'tc_no', 'no_line',
            'line_amount', 'gst_amt', 'igst_amt', 'sgst_amt', 'cgst_amt', 'ugst_amt',
            'rnd_amt', 'net_amt', 'created_at',
        ]

    def validate_line_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one line item is required.')
        return value

    def validate(self, attrs):
        tc_cd = self.context['tc_cd']
        if tc_cd == TcCd.SALES_RETURN and not attrs.get('against_invoice'):
            raise serializers.ValidationError({'against_invoice': 'Required for a sales return.'})
        if attrs.get('against_invoice') and attrs['against_invoice'].tc_cd != TcCd.INVOICE:
            raise serializers.ValidationError({'against_invoice': 'Must reference an invoice.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        tc_cd = self.context['tc_cd']
        request = self.context['request']
        line_items = validated_data.pop('line_items')

        fy_yr = financial_year(validated_data['inv_date'])
        rgn_cd = self.context.get('rgn_cd') or ''
        tc_no = next_transaction_number(fy_yr, rgn_cd, tc_cd)

        against_invoice = validated_data.get('against_invoice')
        against_no = against_invoice.doc_no if against_invoice else ''

        header = TrxnMast.objects.create(
            tc_cd=tc_cd, fy_yr=fy_yr, rgn_cd=rgn_cd, tc_no=tc_no,
            against_no=against_no, created_by=request.user,
            **validated_data,
        )

        computed_rows = []
        line_objs = []
        for idx, line in enumerate(line_items, start=1):
            item = line.get('item')
            gst_rate = item.gst_rate if item else Decimal('0')
            tax = compute_line_tax(line['qty'], line['rate'], gst_rate, header.gst_type)
            computed_rows.append(tax)
            line_objs.append(TrxnLine(
                header=header, line_no=idx, line_type=line.get('line_type', LineType.NORMAL),
                item=item, default_desc=item.item_name if item else '',
                extra_desc=line.get('extra_desc', ''),
                qty=line['qty'], rate=line['rate'], hsn_code=item.hsn_code if item else '',
                **tax,
            ))
        TrxnLine.objects.bulk_create(line_objs)

        totals = compute_header_totals(computed_rows)
        header.no_line = len(line_objs)
        header.last_line_no = len(line_objs)
        for field, value in totals.items():
            setattr(header, field, value)
        header.save()

        return header
