from rest_framework.routers import DefaultRouter

from .views import InvoiceViewSet, SalesReturnViewSet

router = DefaultRouter()
router.register('invoices', InvoiceViewSet, basename='invoice')
router.register('sales-returns', SalesReturnViewSet, basename='sales-return')

urlpatterns = router.urls
