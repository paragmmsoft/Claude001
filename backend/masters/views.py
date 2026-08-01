from rest_framework import filters, viewsets

from core.permissions import IsAdminOrReadOnly

from .models import ClientMaster, ItemMaster
from .serializers import ClientMasterSerializer, ItemMasterSerializer


class ClientMasterViewSet(viewsets.ModelViewSet):
    queryset = ClientMaster.objects.all()
    serializer_class = ClientMasterSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['client_code', 'client_name', 'gst']


class ItemMasterViewSet(viewsets.ModelViewSet):
    queryset = ItemMaster.objects.all()
    serializer_class = ItemMasterSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['item_code', 'item_name', 'hsn_code']
