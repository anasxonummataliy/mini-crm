from django.urls import path

from apps.tasks.views import CommentDetailView

urlpatterns = [
    path("<uuid:pk>/", CommentDetailView.as_view(), name="comment-detail"),
]
