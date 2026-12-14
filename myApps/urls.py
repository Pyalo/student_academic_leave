
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    LeaveApplicationViewSet,
    StudentRegistrationView,
    StudentLoginView,
)

router = DefaultRouter()

router.register(
    r'leave-applications',
    LeaveApplicationViewSet,
    basename='leave-application'
)

urlpatterns = [
    path('api/register/', StudentRegistrationView.as_view()),
    path('api/login/', StudentLoginView.as_view()),
    path('api/', include(router.urls)),
]
