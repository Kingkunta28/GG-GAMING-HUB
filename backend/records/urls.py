from rest_framework.routers import DefaultRouter
from .views import InventoryRecordViewSet

router = DefaultRouter()
router.register("", InventoryRecordViewSet, basename="record")
urlpatterns = router.urls
