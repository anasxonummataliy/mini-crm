from django.db.models import Count
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.clients.models import Client
from apps.common.permissions import IsActiveUser
from apps.tasks.models import Task
from apps.tasks.serializers import TaskReadSerializer
from apps.tasks.views import get_accessible_tasks_queryset
from apps.users.models import User


@extend_schema(tags=["Dashboard"])
class DashboardSummaryView(APIView):
    permission_classes = (IsActiveUser,)

    def get(self, request):
        user = request.user
        now = timezone.now()

        tasks_qs = get_accessible_tasks_queryset(user)

        if user.role == "admin":
            clients_count = Client.objects.filter(is_deleted=False).count()
            users_stats = {
                "total": User.objects.count(),
                "active": User.objects.filter(is_active=True).count(),
            }
        elif user.role == "manager":
            clients_count = Client.objects.filter(
                is_deleted=False, created_by=user
            ).count()
            users_stats = None
        else:
            clients_count = 0
            users_stats = None

        status_counts_raw = dict(
            tasks_qs.values_list("status").annotate(count=Count("id"))
        )
        tasks_by_status = {
            choice.value: status_counts_raw.get(choice.value, 0)
            for choice in Task.Status
        }

        priority_counts_raw = dict(
            tasks_qs.values_list("priority").annotate(count=Count("id"))
        )
        tasks_by_priority = {
            choice.value: priority_counts_raw.get(choice.value, 0)
            for choice in Task.Priority
        }

        overdue_count = tasks_qs.filter(
            due_date__lt=now,
            status__in=[Task.Status.NEW, Task.Status.IN_PROGRESS],
        ).count()

        payload = {
            "role": user.role,
            "clients_count": clients_count,
            "tasks_total": tasks_qs.count(),
            "tasks_overdue": overdue_count,
            "tasks_by_status": tasks_by_status,
            "tasks_by_priority": tasks_by_priority,
        }
        if users_stats is not None:
            payload["users"] = users_stats

        return Response(payload)


@extend_schema(tags=["Dashboard"])
class DashboardTasksView(APIView):
    permission_classes = (IsActiveUser,)

    def get(self, request):
        now = timezone.now()
        tasks_qs = get_accessible_tasks_queryset(request.user)

        recent_tasks = tasks_qs.order_by("-created_at")[:10]
        overdue_tasks = tasks_qs.filter(
            due_date__lt=now,
            status__in=[Task.Status.NEW, Task.Status.IN_PROGRESS],
        ).order_by("due_date")[:10]

        return Response(
            {
                "recent_tasks": TaskReadSerializer(recent_tasks, many=True).data,
                "overdue_tasks": TaskReadSerializer(overdue_tasks, many=True).data,
            }
        )
