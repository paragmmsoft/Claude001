from rest_framework.routers import DefaultRouter

from .views import ClientMasterViewSet, ItemMasterViewSet

router = DefaultRouter()
router.register('clients', ClientMasterViewSet, basename='client')
router.register('items', ItemMasterViewSet, basename='item')

urlpatterns = router.urls
