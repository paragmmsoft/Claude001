from rest_framework import serializers

from .models import CompanyProfile


class CompanyProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyProfile
        fields = [
            'name', 'short_code', 'address', 'mobile', 'email', 'gstin',
            'bank_account_no', 'bank_name', 'bank_ifsc', 'cheque_favour_name',
            'terms', 'reverse_charge_applicable', 'footer_tagline', 'signatory_label',
        ]
