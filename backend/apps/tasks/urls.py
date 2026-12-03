from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.tasks.views import TaskCommentListCreateView, TaskViewSet

router = DefaultRouter()
router.register("", TaskViewSet, basename="task")

urlpatterns = [
    path("<uuid:task_id>/comments/", TaskCommentListCreateView.as_view(), name="task-comments"),
    path("", include(router.urls)),
]
