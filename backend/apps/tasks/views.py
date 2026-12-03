from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission
from rest_framework.response import Response

from apps.common.permissions import IsActiveUser, IsAdminOrManager
from apps.tasks.filters import TaskFilter
from apps.tasks.models import Task, TaskComment
from apps.tasks.serializers import (
    TaskAssignSerializer,
    TaskCommentSerializer,
    TaskReadSerializer,
    TaskStatusSerializer,
    TaskWriteSerializer,
)


class IsCommentAuthor(BasePermission):
    """Only the comment author can edit or delete a comment."""

    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id


def get_accessible_tasks_queryset(user):
    qs = Task.objects.select_related("client", "assigned_to", "created_by")
    if user.role == "admin":
        return qs
    if user.role == "manager":
        return qs.filter(created_by=user)
    return qs.filter(assigned_to=user)


@extend_schema(tags=["Tasks"])
class TaskViewSet(viewsets.ModelViewSet):
    filterset_class = TaskFilter
    search_fields = ("title", "description")
    ordering_fields = ("created_at", "updated_at", "due_date", "priority", "status")

    def get_queryset(self):
        return get_accessible_tasks_queryset(self.request.user)

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy", "assign"):
            return [IsAdminOrManager()]
        return [IsActiveUser()]

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return TaskWriteSerializer
        if self.action == "update_status":
            return TaskStatusSerializer
        if self.action == "assign":
            return TaskAssignSerializer
        return TaskReadSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @extend_schema(request=TaskStatusSerializer, responses=TaskReadSerializer)
    @action(detail=True, methods=["patch", "post"], url_path="status")
    def update_status(self, request, pk=None):
        task = self.get_object()
        serializer = self.get_serializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(request=TaskAssignSerializer, responses=TaskReadSerializer)
    @action(detail=True, methods=["patch", "post"], url_path="assign")
    def assign(self, request, pk=None):
        task = self.get_object()
        serializer = self.get_serializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


@extend_schema(tags=["Comments"])
class TaskCommentListCreateView(generics.ListCreateAPIView):
    serializer_class = TaskCommentSerializer
    permission_classes = (IsActiveUser,)

    def get_task(self):
        task = get_object_or_404(Task, pk=self.kwargs["task_id"])
        user = self.request.user
        if user.role == "admin":
            return task
        if user.role == "manager" and task.created_by_id == user.id:
            return task
        if user.role == "employee" and task.assigned_to_id == user.id:
            return task
        raise PermissionDenied("Sizda bu topshiriq izohlariga kirish huquqi yo'q.")

    def get_queryset(self):
        task = self.get_task()
        return TaskComment.objects.select_related("user").filter(task=task)

    def perform_create(self, serializer):
        task = self.get_task()
        serializer.save(task=task, user=self.request.user)


@extend_schema(tags=["Comments"])
class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = TaskComment.objects.select_related("user", "task")
    serializer_class = TaskCommentSerializer
    permission_classes = (IsActiveUser, IsCommentAuthor)

    def get_object(self):
        obj = super().get_object()
        if self.request.method in ("PATCH", "PUT", "DELETE"):
            self.check_object_permissions(self.request, obj)
            return obj
        # For GET, verify user has access to the parent task
        user = self.request.user
        task = obj.task
        if (
            user.role == "admin"
            or (user.role == "manager" and task.created_by_id == user.id)
            or (user.role == "employee" and task.assigned_to_id == user.id)
        ):
            return obj
        raise PermissionDenied("Sizda bu izohni ko'rish huquqi yo'q.")
