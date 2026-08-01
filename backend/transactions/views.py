from rest_framework import filters, viewsets
from rest_framework.permissions import IsAuthenticated

from .models import TcCd, TrxnMast
from .serializers import TrxnMastSerializer
from .services import default_region_code


class BaseTransactionViewSet(viewsets.ModelViewSet):
    """Shared behaviour for Invoices and Sales Returns.

    Both document types are TrxnMast/TrxnLine rows distinguished only by
    tc_cd; updates aren't supported since numbering/GST totals are computed
    once at creation time -- corrections should be a new document (a sales
    return against an invoice, or a fresh corrected document).
    """

    serializer_class = TrxnMastSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'delete', 'head', 'options']
    filter_backends = [filters.SearchFilter]
    search_fields = ['tc_no', 'client__client_name', 'client__client_code', 'remark']
    tc_cd = None

    def get_queryset(self):
        return (
            TrxnMast.objects.filter(tc_cd=self.tc_cd)
            .select_related('client', 'created_by', 'against_invoice')
            .prefetch_related('lines')
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['tc_cd'] = self.tc_cd
        context['rgn_cd'] = default_region_code()
        return context


class InvoiceViewSet(BaseTransactionViewSet):
    tc_cd = TcCd.INVOICE


class SalesReturnViewSet(BaseTransactionViewSet):
    tc_cd = TcCd.SALES_RETURN
